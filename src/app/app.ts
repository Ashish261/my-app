import { Component, HostListener } from '@angular/core';

import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: 'app.css',
  templateUrl: 'app.html',
})
export class App {
  public isLightTheme = true;

  @HostListener('document:pointermove', ['$event'])
  onPointerMove(event: PointerEvent) {
    this.addCursorHeart(event.clientX, event.clientY);
  }

  @HostListener('document:pointerdown', ['$event'])
  onPointerDown(event: PointerEvent) {
    if (event.pointerType !== 'mouse') {
      this.addCursorHeart(event.clientX, event.clientY);
    }
  }

  private addCursorHeart(clientX: number, clientY: number) {
    const heart = document.createElement('span');
    heart.className = 'cursor-heart';
    heart.style.left = `${clientX}px`;
    heart.style.top = `${clientY}px`;
    document.body.appendChild(heart);

    window.setTimeout(() => heart.remove(), 1000);
  }

  onThemeSwitchChange() {
    this.isLightTheme = !this.isLightTheme;

    document.body.setAttribute(
      'data-theme',
      this.isLightTheme ? 'light' : 'dark'
    );
  }
}
