import { Component, HostListener, OnDestroy } from '@angular/core';

import { RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: 'app.css',
  templateUrl: 'app.html',
})
export class App implements OnDestroy {
  public isLightTheme = true;
  private readonly heldTouchPositions = new Map<
    number,
    { clientX: number; clientY: number }
  >();
  private readonly touchHeartIntervals = new Map<number, number>();

  @HostListener('document:pointermove', ['$event'])
  onPointerMove(event: PointerEvent) {
    if (event.pointerType === 'touch') {
      const position = this.heldTouchPositions.get(event.pointerId);
      if (position) {
        position.clientX = event.clientX;
        position.clientY = event.clientY;
        return;
      }
    }

    this.addCursorHeart(event.clientX, event.clientY);
  }

  @HostListener('document:pointerdown', ['$event'])
  onPointerDown(event: PointerEvent) {
    if (event.pointerType === 'mouse') {
      return;
    }

    this.addCursorHeart(event.clientX, event.clientY);

    if (event.pointerType !== 'touch') {
      return;
    }

    const position = { clientX: event.clientX, clientY: event.clientY };
    this.heldTouchPositions.set(event.pointerId, position);
    if (this.touchHeartIntervals.has(event.pointerId)) {
      return;
    }

    const interval = window.setInterval(() => {
      const currentPosition = this.heldTouchPositions.get(event.pointerId);
      if (currentPosition) {
        this.addCursorHeart(currentPosition.clientX, currentPosition.clientY);
      }
    }, 150);
    this.touchHeartIntervals.set(event.pointerId, interval);
  }

  @HostListener('document:pointerup', ['$event'])
  onPointerUp(event: PointerEvent) {
    this.stopTouchTrail(event.pointerId);
  }

  @HostListener('document:pointercancel', ['$event'])
  onPointerCancel(event: PointerEvent) {
    this.stopTouchTrail(event.pointerId);
  }

  ngOnDestroy() {
    for (const interval of this.touchHeartIntervals.values()) {
      window.clearInterval(interval);
    }
    this.touchHeartIntervals.clear();
    this.heldTouchPositions.clear();
  }

  private addCursorHeart(clientX: number, clientY: number) {
    const heart = document.createElement('span');
    heart.className = 'cursor-heart';
    heart.style.left = `${clientX}px`;
    heart.style.top = `${clientY}px`;
    document.body.appendChild(heart);

    window.setTimeout(() => heart.remove(), 1000);
  }

  private stopTouchTrail(pointerId: number) {
    const interval = this.touchHeartIntervals.get(pointerId);
    if (interval !== undefined) {
      window.clearInterval(interval);
      this.touchHeartIntervals.delete(pointerId);
    }
    this.heldTouchPositions.delete(pointerId);
  }

  onThemeSwitchChange() {
    this.isLightTheme = !this.isLightTheme;

    document.body.setAttribute(
      'data-theme',
      this.isLightTheme ? 'light' : 'dark'
    );
  }
}
