import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VideoCallService, CallState } from '../../../../core/services/video-call.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-video-call',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './video-call.component.html',
  styleUrls: ['./video-call.component.css']
})
export class VideoCallComponent implements OnInit, OnDestroy {
  @ViewChild('localVideo') localVideoElement!: ElementRef<HTMLVideoElement>;
  @ViewChild('remoteVideo') remoteVideoElement!: ElementRef<HTMLVideoElement>;

  callState: CallState = {
    callId: null,
    isActive: false,
    isIncoming: false,
    isMuted: false,
    isVideoOff: false
  };

  private subscriptions: Subscription[] = [];

  constructor(private videoCallService: VideoCallService) {}

  ngOnInit(): void {
    // Subscribe to call state changes
    this.subscriptions.push(
      this.videoCallService.callState$.subscribe(state => {
        this.callState = state;
      })
    );

    // Subscribe to local stream
    this.subscriptions.push(
      this.videoCallService.localStream$.subscribe(stream => {
        if (this.localVideoElement) {
          this.localVideoElement.nativeElement.srcObject = stream;
        }
      })
    );

    // Subscribe to remote stream
    this.subscriptions.push(
      this.videoCallService.remoteStream$.subscribe(stream => {
        if (this.remoteVideoElement) {
          this.remoteVideoElement.nativeElement.srcObject = stream;
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  async acceptCall(): Promise<void> {
    if (this.callState.callId && this.callState.callerId) {
      await this.videoCallService.acceptCall(this.callState.callId, this.callState.callerId);
    }
  }

  async rejectCall(): Promise<void> {
    if (this.callState.callId && this.callState.callerId) {
      await this.videoCallService.rejectCall(this.callState.callId, this.callState.callerId);
    }
  }

  async endCall(): Promise<void> {
    await this.videoCallService.endCall();
  }

  async toggleMute(): Promise<void> {
    await this.videoCallService.toggleMute();
  }

  async toggleVideo(): Promise<void> {
    await this.videoCallService.toggleVideo();
  }
}
