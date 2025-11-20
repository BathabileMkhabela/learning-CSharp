// app.ts (root component)
import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet], // ✅ RouterOutlet must be imported for routing
  templateUrl: './app.html',
  styleUrls: ['./app.css'] // fix typo: styleUrls, not styleUrl
})
export class App {
  protected readonly title = signal('get-in-touch');
}
