import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Home } from './home';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders the breathing background heart', () => {
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('.back .breathing-heart')
    ).toBeTruthy();
  });

  it('creates cursor hearts on pointer movement and touch', () => {
    fixture.detectChanges();

    document.dispatchEvent(
      new MouseEvent('pointermove', {
        bubbles: true,
        clientX: 120,
        clientY: 240,
      })
    );
    const pointerHeart = document.querySelector(
      '.cursor-heart'
    ) as HTMLElement | null;
    expect(pointerHeart?.style.left).toBe('120px');
    expect(pointerHeart?.style.top).toBe('240px');
    pointerHeart?.remove();

    const touch = new MouseEvent('pointerdown', {
      bubbles: true,
      clientX: 80,
      clientY: 100,
    });
    Object.defineProperties(touch, {
      pointerId: { value: 1 },
      pointerType: { value: 'touch' },
    });
    document.dispatchEvent(touch);

    const touchHeart = document.querySelector(
      '.cursor-heart'
    ) as HTMLElement | null;
    expect(touchHeart?.style.left).toBe('80px');
    expect(touchHeart?.style.top).toBe('100px');
    touchHeart?.remove();
    fixture.destroy();
  });

  it('continues creating hearts while touch is held and stops on release', async () => {
    fixture.detectChanges();

    const touchStart = new MouseEvent('pointerdown', {
      bubbles: true,
      clientX: 80,
      clientY: 100,
    });
    Object.defineProperties(touchStart, {
      pointerId: { value: 2 },
      pointerType: { value: 'touch' },
    });
    document.dispatchEvent(touchStart);

    await new Promise((resolve) => window.setTimeout(resolve, 180));
    const heartsWhileHeld = document.querySelectorAll('.cursor-heart').length;
    expect(heartsWhileHeld).toBeGreaterThan(1);

    const touchEnd = new MouseEvent('pointerup', { bubbles: true });
    Object.defineProperties(touchEnd, {
      pointerId: { value: 2 },
      pointerType: { value: 'touch' },
    });
    document.dispatchEvent(touchEnd);

    const heartsAtRelease = document.querySelectorAll('.cursor-heart').length;
    await new Promise((resolve) => window.setTimeout(resolve, 180));
    expect(document.querySelectorAll('.cursor-heart').length).toBe(heartsAtRelease);
  });

  it('requires a pull before firing, then bursts the heart and resets', () => {
    vi.useFakeTimers();

    try {
      fixture.detectChanges();
      const arrow = fixture.nativeElement.querySelector(
        '.arrow'
      ) as HTMLButtonElement;
      const pointerEvent = (
        type: string,
        clientX: number,
        clientY: number,
        pointerType = 'mouse'
      ) => {
        const event = new MouseEvent(type, {
          bubbles: true,
          clientX,
          clientY,
        });
        Object.defineProperties(event, {
          pointerId: { value: 1 },
          pointerType: { value: pointerType },
        });
        return event;
      };

      arrow.dispatchEvent(pointerEvent('pointerdown', 300, 300));
      arrow.dispatchEvent(pointerEvent('pointerup', 300, 300));
      expect(component.isShooting).toBe(false);

      arrow.dispatchEvent(pointerEvent('pointerdown', 300, 300, 'touch'));
      arrow.dispatchEvent(pointerEvent('pointermove', 260, 340, 'touch'));
      arrow.dispatchEvent(pointerEvent('pointerup', 260, 340, 'touch'));
      expect(component.isShooting).toBe(true);

      vi.advanceTimersByTime(680);
      expect(component.isHeartPiercing).toBe(true);
      expect(component.isHeartBursting).toBe(false);

      vi.advanceTimersByTime(320);
      expect(component.isHeartPiercing).toBe(false);
      expect(component.isHeartBursting).toBe(true);
      expect(component.isLoveMessageVisible).toBe(false);
      fixture.detectChanges();
      expect(arrow.classList.contains('is-hidden')).toBe(true);

      vi.advanceTimersByTime(260);
      expect(component.isLoveMessageVisible).toBe(true);
      fixture.detectChanges();
      expect(
        fixture.nativeElement.querySelector('.love-message')?.textContent.trim()
      ).toBe('I love you');

      vi.advanceTimersByTime(2000);
      expect(component.isShooting).toBe(false);
      expect(component.isHeartPiercing).toBe(false);
      expect(component.isHeartBursting).toBe(false);
      expect(component.isLoveMessageVisible).toBe(false);
      fixture.detectChanges();
      expect(arrow.classList.contains('is-hidden')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
