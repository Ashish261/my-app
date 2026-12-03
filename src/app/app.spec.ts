import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the breathing background heart', () => {
    const fixture = TestBed.createComponent(App);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.back .heart')).toBeTruthy();
  });

  it('creates a heart on pointer movement', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    document.dispatchEvent(
      new MouseEvent('pointermove', {
        bubbles: true,
        clientX: 120,
        clientY: 240,
      })
    );

    const heart = document.querySelector('.cursor-heart') as HTMLElement | null;
    expect(heart?.style.left).toBe('120px');
    expect(heart?.style.top).toBe('240px');

    heart?.remove();
    fixture.destroy();
  });

  it('creates a heart when a touch starts', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const touch = new MouseEvent('pointerdown', {
      bubbles: true,
      clientX: 80,
      clientY: 100,
    });
    Object.defineProperty(touch, 'pointerType', { value: 'touch' });
    document.dispatchEvent(touch);

    const heart = document.querySelector('.cursor-heart') as HTMLElement | null;
    expect(heart?.style.left).toBe('80px');
    expect(heart?.style.top).toBe('100px');

    heart?.remove();
    fixture.destroy();
  });

  it('continues creating hearts while touch is held and stops on release', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const touchStart = new MouseEvent('pointerdown', {
      bubbles: true,
      clientX: 80,
      clientY: 100,
    });
    Object.defineProperties(touchStart, {
      pointerId: { value: 1 },
      pointerType: { value: 'touch' },
    });
    document.dispatchEvent(touchStart);

    await new Promise((resolve) => window.setTimeout(resolve, 180));
    const heartsWhileHeld = document.querySelectorAll('.cursor-heart').length;
    expect(heartsWhileHeld).toBeGreaterThan(1);

    const touchEnd = new MouseEvent('pointerup', { bubbles: true });
    Object.defineProperties(touchEnd, {
      pointerId: { value: 1 },
      pointerType: { value: 'touch' },
    });
    document.dispatchEvent(touchEnd);

    const heartsAtRelease = document.querySelectorAll('.cursor-heart').length;
    await new Promise((resolve) => window.setTimeout(resolve, 180));
    expect(document.querySelectorAll('.cursor-heart').length).toBe(heartsAtRelease);

    document.querySelectorAll('.cursor-heart').forEach((heart) => heart.remove());
    fixture.destroy();
  });
});
