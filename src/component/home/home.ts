import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  ViewChild,
  inject,
} from '@angular/core';

@Component({
  imports: [],
  selector: 'app-home',
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home implements AfterViewInit, OnDestroy {
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  public isLightTheme = true;
  public isShooting = false;
  public isDrawing = false;
  public isHeartPiercing = false;
  public isHeartBursting = false;
  public isLoveMessageVisible = false;
  public readonly burstAngles = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324];
  public arrowTransform = 'translate(-75%, -50%) rotate(-70deg)';
  public bowTransform = 'translate(-8%, -50%)';
  public bowStringPath = 'M10 8 L69 68 L110 130';
  @ViewChild('bowSvg')
  private bowSvg?: ElementRef<SVGSVGElement>;
  @ViewChild('arrowHandle')
  private arrowHandle?: ElementRef<HTMLButtonElement>;
  @ViewChild('heartTarget')
  private heartTarget?: ElementRef<HTMLDivElement>;
  private impactTimeout: number | undefined;
  private resetTimeout: number | undefined;
  private arrowAngle = (-70 * Math.PI) / 180;
  private arrowAngleDegrees = -70;
  private aimOffsetX = 0;
  private aimOffsetY = 0;
  private activePointerId: number | undefined;
  private dragStartX = 0;
  private dragStartY = 0;
  private arrowDragX = 0;
  private arrowDragY = 0;
  private pullDistance = 0;
  private keyboardDrawing = false;
  private readonly heldTouchPositions = new Map<
    number,
    { clientX: number; clientY: number }
  >();
  private readonly touchHeartIntervals = new Map<number, number>();

  ngAfterViewInit() {
    this.updateAimAngle();
  }

  @HostListener('window:resize')
  onWindowResize() {
    if (!this.isDrawing && !this.isShooting) {
      this.updateAimAngle();
    }
  }

  // @HostListener('document:pointermove', ['$event'])
  // onPointerMove(event: PointerEvent) {
  //   if (event.pointerType === 'touch') {
  //     const position = this.heldTouchPositions.get(event.pointerId);
  //     if (position) {
  //       position.clientX = event.clientX;
  //       position.clientY = event.clientY;
  //       return;
  //     }
  //   }

  //   this.addCursorHeart(event.clientX, event.clientY);
  // }

  // @HostListener('document:pointerdown', ['$event'])
  // onPointerDown(event: PointerEvent) {
  //   if (event.pointerType === 'mouse') {
  //     return;
  //   }

  //   this.addCursorHeart(event.clientX, event.clientY);

  //   if (event.pointerType !== 'touch') {
  //     return;
  //   }

  //   const position = { clientX: event.clientX, clientY: event.clientY };
  //   this.heldTouchPositions.set(event.pointerId, position);
  //   if (this.touchHeartIntervals.has(event.pointerId)) {
  //     return;
  //   }

  //   const interval = window.setInterval(() => {
  //     const currentPosition = this.heldTouchPositions.get(event.pointerId);
  //     if (currentPosition) {
  //       this.addCursorHeart(currentPosition.clientX, currentPosition.clientY);
  //     }
  //   }, 150);
  //   this.touchHeartIntervals.set(event.pointerId, interval);
  // }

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

    if (this.impactTimeout !== undefined) {
      window.clearTimeout(this.impactTimeout);
    }
    if (this.resetTimeout !== undefined) {
      window.clearTimeout(this.resetTimeout);
    }
  }

  beginArrowDrag(event: PointerEvent) {
    if (this.isShooting || this.isDrawing) {
      return;
    }

    this.updateAimAngle();
    event.preventDefault();
    this.isDrawing = true;
    this.activePointerId = event.pointerId;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;

    if (
      event.isTrusted &&
      event.currentTarget instanceof HTMLButtonElement &&
      'setPointerCapture' in event.currentTarget
    ) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  }

  moveArrow(event: PointerEvent) {
    if (!this.isDrawing || event.pointerId !== this.activePointerId) {
      return;
    }

    event.preventDefault();
    const backwardX = -Math.cos(this.arrowAngle);
    const backwardY = -Math.sin(this.arrowAngle);
    const distance =
      (event.clientX - this.dragStartX) * backwardX +
      (event.clientY - this.dragStartY) * backwardY;
    this.pullDistance = Math.max(0, Math.min(32, distance));
    this.arrowDragX = backwardX * this.pullDistance;
    this.arrowDragY = backwardY * this.pullDistance;
    this.updateArrowTransform();
  }

  releaseArrow(event: PointerEvent) {
    if (!this.isDrawing || event.pointerId !== this.activePointerId) {
      return;
    }

    this.activePointerId = undefined;
    this.isDrawing = false;

    if (this.pullDistance >= 16) {
      this.launchArrow();
      return;
    }

    this.resetArrowPosition();
  }

  cancelArrowDrag(event: PointerEvent) {
    if (!this.isDrawing || event.pointerId !== this.activePointerId) {
      return;
    }

    this.activePointerId = undefined;
    this.isDrawing = false;
    this.resetArrowPosition();
  }

  onArrowKeyDown(event: KeyboardEvent) {
    if (
      (event.key !== ' ' && event.key !== 'Enter') ||
      this.isShooting ||
      this.isDrawing
    ) {
      return;
    }

    event.preventDefault();
    this.keyboardDrawing = true;
    this.isDrawing = true;
    this.pullDistance = 32;
    this.arrowDragX = -Math.cos(this.arrowAngle) * this.pullDistance;
    this.arrowDragY = -Math.sin(this.arrowAngle) * this.pullDistance;
    this.updateArrowTransform();
  }

  onArrowKeyUp(event: KeyboardEvent) {
    if (
      (event.key !== ' ' && event.key !== 'Enter') ||
      !this.keyboardDrawing
    ) {
      return;
    }

    event.preventDefault();
    this.keyboardDrawing = false;
    this.isDrawing = false;
    this.launchArrow();
  }

  private launchArrow() {
    if (this.isShooting) {
      return;
    }

    const arrow = this.arrowHandle?.nativeElement;
    const heart = this.heartTarget?.nativeElement;
    if (arrow && heart) {
      const arrowRect = arrow.getBoundingClientRect();
      const heartRect = heart.getBoundingClientRect();
      const arrowCenterX = arrowRect.left + arrowRect.width / 2;
      const arrowCenterY = arrowRect.top + arrowRect.height / 2;
      const arrowTipX =
        arrowCenterX + (arrow.offsetWidth / 2) * Math.cos(this.arrowAngle);
      const arrowTipY =
        arrowCenterY + (arrow.offsetWidth / 2) * Math.sin(this.arrowAngle);
      const heartCenterX = heartRect.left + heartRect.width / 2;
      const heartCenterY = heartRect.top + heartRect.height / 2;

      this.arrowDragX += heartCenterX - arrowTipX;
      this.arrowDragY += heartCenterY - arrowTipY;
      this.updateArrowTransform();
    }

    this.isShooting = true;
    this.isLoveMessageVisible = false;
    this.impactTimeout = window.setTimeout(() => {
      this.isHeartPiercing = true;
      this.changeDetectorRef.markForCheck();
      this.resetTimeout = window.setTimeout(() => {
        this.isHeartPiercing = false;
        this.isHeartBursting = true;
        this.changeDetectorRef.markForCheck();
        this.resetTimeout = window.setTimeout(() => {
          this.isLoveMessageVisible = true;
          this.changeDetectorRef.markForCheck();
          this.resetTimeout = window.setTimeout(() => {
            this.isHeartBursting = false;
            this.isLoveMessageVisible = false;
            this.isShooting = false;
            this.resetArrowPosition();
            this.impactTimeout = undefined;
            this.resetTimeout = undefined;
            this.changeDetectorRef.markForCheck();
          }, 2000);
        }, 260);
      }, 320);
    }, 680);
  }

  private updateArrowTransform() {
    this.arrowTransform = `translate(calc(-75% + ${this.aimOffsetX + this.arrowDragX}px), calc(-50% + ${this.aimOffsetY + this.arrowDragY}px)) rotate(${this.arrowAngleDegrees}deg)`;
    if (this.isDrawing && this.bowSvg) {
      const bounds = this.bowSvg.nativeElement.getBoundingClientRect();
      const nockX = Math.max(
        5,
        Math.min(69, 69 + (this.arrowDragX * 140) / bounds.width)
      );
      const nockY = Math.max(
        8,
        Math.min(130, 68 + (this.arrowDragY * 140) / bounds.height)
      );
      this.bowStringPath = `M10 8 L${nockX.toFixed(1)} ${nockY.toFixed(1)} L110 130`;
    } else if (!this.isShooting) {
      this.bowStringPath = 'M10 8 L69 68 L110 130';
    }
  }

  private resetArrowPosition() {
    this.arrowDragX = 0;
    this.arrowDragY = 0;
    this.pullDistance = 0;
    this.updateArrowTransform();
  }

  private updateAimAngle() {
    const bow = this.bowSvg?.nativeElement;
    const arrow = this.arrowHandle?.nativeElement;
    const heart = this.heartTarget?.nativeElement;
    if (!bow || !arrow || !heart || typeof bow.getScreenCTM !== 'function') {
      return;
    }

    const defaultBowAngle = (-43 * Math.PI) / 180;
    const defaultArrowAngle = (-43 * Math.PI) / 180;
    this.bowTransform = 'translate(-8%, -50%)';
    bow.style.transform = this.bowTransform;
    const baseTransform = bow.getScreenCTM();
    if (!baseTransform) {
      return;
    }

    const nockPoint = bow.createSVGPoint();
    nockPoint.x = 69;
    nockPoint.y = 68;
    const baseNock = nockPoint.matrixTransform(baseTransform);
    let nock = baseNock;
    const heartBounds = heart.getBoundingClientRect();
    let angle = 0;

    for (let iteration = 0; iteration < 4; iteration += 1) {
      angle = Math.atan2(
        heartBounds.top + heartBounds.height / 2 - nock.y,
        heartBounds.left + heartBounds.width / 2 - nock.x
      );
      const bowRotation = ((angle - defaultBowAngle) * 180) / Math.PI;
      this.bowTransform = `translate(-8%, -50%) rotate(${bowRotation}deg)`;
      bow.style.transform = this.bowTransform;
      const currentTransform = bow.getScreenCTM();
      if (!currentTransform) {
        return;
      }
      nock = nockPoint.matrixTransform(currentTransform);
    }

    this.arrowAngle = Math.atan2(
      heartBounds.top + heartBounds.height / 2 - nock.y,
      heartBounds.left + heartBounds.width / 2 - nock.x
    );
    this.arrowAngleDegrees = (this.arrowAngle * 180) / Math.PI;
    const arrowAnchorOffsetX = arrow.offsetWidth / 4;
    this.aimOffsetX =
      nock.x -
      baseNock.x +
      arrowAnchorOffsetX +
      (arrow.offsetWidth / 2) *
        (Math.cos(this.arrowAngle) - Math.cos(defaultArrowAngle));
    this.aimOffsetY =
      nock.y -
      baseNock.y +
      (arrow.offsetWidth / 2) *
        (Math.sin(this.arrowAngle) - Math.sin(defaultArrowAngle));
    this.updateArrowTransform();
    this.changeDetectorRef.markForCheck();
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
