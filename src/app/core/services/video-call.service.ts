import { Injectable } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { BehaviorSubject, Subject } from 'rxjs';

export interface CallState {
  callId: string | null;
  isActive: boolean;
  isIncoming: boolean;
  callerId?: string;
  callerName?: string;
  targetUserId?: string;
  callType?: 'video' | 'audio';
  isMuted: boolean;
  isVideoOff: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class VideoCallService {
  private hubConnection?: signalR.HubConnection;
  private peerConnection?: RTCPeerConnection;

  private localStream?: MediaStream;
  private remoteStream?: MediaStream;

  // Observable states
  private callStateSubject = new BehaviorSubject<CallState>({
    callId: null,
    isActive: false,
    isIncoming: false,
    isMuted: false,
    isVideoOff: false
  });
  public callState$ = this.callStateSubject.asObservable();

  private localStreamSubject = new Subject<MediaStream>();
  public localStream$ = this.localStreamSubject.asObservable();

  private remoteStreamSubject = new Subject<MediaStream>();
  public remoteStream$ = this.remoteStreamSubject.asObservable();

  // ICE servers configuration (STUN servers)
  private iceServers = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  constructor() {}

  async startConnection(): Promise<void> {
    const token = localStorage.getItem('token');
    if (!token) {
      return Promise.reject('No token available');
    }

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl('http://localhost:5114/hubs/videocall', {
        accessTokenFactory: () => token
      })
      .withAutomaticReconnect()
      .build();

    // Set up SignalR event handlers
    this.setupSignalRHandlers();

    return this.hubConnection.start()
      .then(() => console.log('VideoCall SignalR Connected'))
      .catch(err => console.error('Error connecting to VideoCall hub:', err));
  }

  private setupSignalRHandlers(): void {
    if (!this.hubConnection) return;

    // Incoming call
    this.hubConnection.on('IncomingCall', (data: any) => {
      console.log('Incoming call:', data);
      this.callStateSubject.next({
        ...this.callStateSubject.value,
        callId: data.callId,
        isIncoming: true,
        callerId: data.callerId,
        callerName: data.callerName,
        callType: data.callType
      });
    });

    // Call accepted
    this.hubConnection.on('CallAccepted', async (data: any) => {
      console.log('Call accepted:', data);
      this.callStateSubject.next({
        ...this.callStateSubject.value,
        isActive: true,
        isIncoming: false
      });

      // Create and send offer
      await this.createOffer(data.callId, data.userId);
    });

    // Call rejected
    this.hubConnection.on('CallRejected', (data: any) => {
      console.log('Call rejected:', data);
      this.endCall();
    });

    // Call failed
    this.hubConnection.on('CallFailed', (data: any) => {
      console.log('Call failed:', data.reason);
      this.endCall();
    });

    // Receive WebRTC offer
    this.hubConnection.on('ReceiveOffer', async (data: any) => {
      console.log('Received offer:', data);
      await this.handleOffer(data.callId, data.offer);
    });

    // Receive WebRTC answer
    this.hubConnection.on('ReceiveAnswer', async (data: any) => {
      console.log('Received answer:', data);
      await this.handleAnswer(data.answer);
    });

    // Receive ICE candidate
    this.hubConnection.on('ReceiveIceCandidate', async (data: any) => {
      console.log('Received ICE candidate:', data);
      await this.handleIceCandidate(data.candidate);
    });

    // Call ended
    this.hubConnection.on('CallEnded', (data: any) => {
      console.log('Call ended:', data);
      this.endCall();
    });

    // User mute toggled
    this.hubConnection.on('UserMuteToggled', (data: any) => {
      console.log('User toggled mute:', data.isMuted);
    });

    // User video toggled
    this.hubConnection.on('UserVideoToggled', (data: any) => {
      console.log('User toggled video:', data.isVideoOff);
    });
  }

  // Initiate a call
  async initiateCall(targetUserId: string, callType: 'video' | 'audio' = 'video'): Promise<void> {
    try {
      // Get local media stream
      await this.getLocalStream(callType === 'video');

      // Send call initiation through SignalR
      await this.hubConnection?.invoke('InitiateCall', targetUserId, callType);

      this.callStateSubject.next({
        ...this.callStateSubject.value,
        targetUserId,
        callType,
        isIncoming: false
      });
    } catch (error) {
      console.error('Error initiating call:', error);
      throw error;
    }
  }

  // Accept incoming call
  async acceptCall(callId: string, callerId: string): Promise<void> {
    try {
      const currentState = this.callStateSubject.value;

      // Get local media stream
      await this.getLocalStream(currentState.callType === 'video');

      // Accept call through SignalR
      await this.hubConnection?.invoke('AcceptCall', callId, callerId);

      this.callStateSubject.next({
        ...currentState,
        isActive: true,
        isIncoming: false
      });
    } catch (error) {
      console.error('Error accepting call:', error);
      throw error;
    }
  }

  // Reject incoming call
  async rejectCall(callId: string, callerId: string): Promise<void> {
    await this.hubConnection?.invoke('RejectCall', callId, callerId);
    this.endCall();
  }

  // Get local media stream
  private async getLocalStream(video: boolean): Promise<void> {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: video ? { width: 1280, height: 720 } : false,
        audio: true
      });

      this.localStreamSubject.next(this.localStream);

      // Initialize peer connection
      this.initializePeerConnection();

      // Add local stream to peer connection
      this.localStream.getTracks().forEach(track => {
        this.peerConnection?.addTrack(track, this.localStream!);
      });
    } catch (error) {
      console.error('Error getting local stream:', error);
      throw error;
    }
  }

  // Initialize WebRTC peer connection
  private initializePeerConnection(): void {
    this.peerConnection = new RTCPeerConnection(this.iceServers);

    // Handle remote stream
    this.peerConnection.ontrack = (event) => {
      console.log('Received remote track:', event);
      if (!this.remoteStream) {
        this.remoteStream = new MediaStream();
        this.remoteStreamSubject.next(this.remoteStream);
      }
      this.remoteStream.addTrack(event.track);
    };

    // Handle ICE candidates
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        const state = this.callStateSubject.value;
        const targetUserId = state.isIncoming ? state.callerId : state.targetUserId;

        this.hubConnection?.invoke('SendIceCandidate',
          state.callId,
          targetUserId,
          event.candidate
        );
      }
    };

    // Handle connection state changes
    this.peerConnection.onconnectionstatechange = () => {
      console.log('Connection state:', this.peerConnection?.connectionState);
      if (this.peerConnection?.connectionState === 'disconnected' ||
          this.peerConnection?.connectionState === 'failed') {
        this.endCall();
      }
    };
  }

  // Create and send WebRTC offer
  private async createOffer(callId: string, targetUserId: string): Promise<void> {
    if (!this.peerConnection) return;

    try {
      const offer = await this.peerConnection.createOffer();
      await this.peerConnection.setLocalDescription(offer);

      await this.hubConnection?.invoke('SendOffer', callId, targetUserId, offer);
    } catch (error) {
      console.error('Error creating offer:', error);
    }
  }

  // Handle received offer
  private async handleOffer(callId: string, offer: RTCSessionDescriptionInit): Promise<void> {
    if (!this.peerConnection) return;

    try {
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer));

      const answer = await this.peerConnection.createAnswer();
      await this.peerConnection.setLocalDescription(answer);

      const state = this.callStateSubject.value;
      await this.hubConnection?.invoke('SendAnswer', callId, state.callerId, answer);
    } catch (error) {
      console.error('Error handling offer:', error);
    }
  }

  // Handle received answer
  private async handleAnswer(answer: RTCSessionDescriptionInit): Promise<void> {
    if (!this.peerConnection) return;

    try {
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
    } catch (error) {
      console.error('Error handling answer:', error);
    }
  }

  // Handle received ICE candidate
  private async handleIceCandidate(candidate: RTCIceCandidateInit): Promise<void> {
    if (!this.peerConnection) return;

    try {
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (error) {
      console.error('Error handling ICE candidate:', error);
    }
  }

  // Toggle mute
  async toggleMute(): Promise<void> {
    if (!this.localStream) return;

    const audioTrack = this.localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      const isMuted = !audioTrack.enabled;

      this.callStateSubject.next({
        ...this.callStateSubject.value,
        isMuted
      });

      const state = this.callStateSubject.value;
      const targetUserId = state.isIncoming ? state.callerId : state.targetUserId;
      await this.hubConnection?.invoke('ToggleMute', state.callId, targetUserId, isMuted);
    }
  }

  // Toggle video
  async toggleVideo(): Promise<void> {
    if (!this.localStream) return;

    const videoTrack = this.localStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      const isVideoOff = !videoTrack.enabled;

      this.callStateSubject.next({
        ...this.callStateSubject.value,
        isVideoOff
      });

      const state = this.callStateSubject.value;
      const targetUserId = state.isIncoming ? state.callerId : state.targetUserId;
      await this.hubConnection?.invoke('ToggleVideo', state.callId, targetUserId, isVideoOff);
    }
  }

  // End call
  async endCall(): Promise<void> {
    const state = this.callStateSubject.value;

    if (state.callId) {
      await this.hubConnection?.invoke('EndCall', state.callId);
    }

    // Stop all tracks
    this.localStream?.getTracks().forEach(track => track.stop());
    this.remoteStream?.getTracks().forEach(track => track.stop());

    // Close peer connection
    this.peerConnection?.close();

    // Reset state
    this.localStream = undefined;
    this.remoteStream = undefined;
    this.peerConnection = undefined;

    this.callStateSubject.next({
      callId: null,
      isActive: false,
      isIncoming: false,
      isMuted: false,
      isVideoOff: false
    });
  }

  stopConnection(): Promise<void> {
    this.endCall();
    if (this.hubConnection) {
      return this.hubConnection.stop();
    }
    return Promise.resolve();
  }
}
