/** CSS pixel coordinates; each component must be finite and within +/-1,000,000. */
export interface TouchGesturePoint { x: number; y: number }

/** Thresholds are positive finite values <=10,000. Swipe distance >= dead zone. */
export interface TouchLocomotionGestureOptions {
  /** Default 270 milliseconds. */
  holdMs?: number;
  /** Default 13 CSS pixels. */
  deadZonePx?: number;
  /** Default 32 CSS pixels. */
  swipePx?: number;
  /** Exclusive tap duration limit, default 330 milliseconds. */
  maxTapMs?: number;
}

export type TouchLocomotionGesture =
  | { type: "tap" }
  | { type: "swipe"; direction: "left" | "right" | "up" | "down" }
  | { type: "look"; dx: number; dy: number }
  | { type: "turn"; dx: number };

export interface TouchLocomotionGestures {
  /** A contact ID is a non-negative safe integer. Duplicate down is ignored.
   * Returns false for invalid/overflow contacts. A fourth contact requires reset.
   */
  begin(id: number, point: TouchGesturePoint, at: number): boolean;
  /** Only forward holds turn; two-contact centroid dragging emits look deltas. */
  update(id: number, point: TouchGesturePoint): TouchLocomotionGesture | undefined;
  /** Forward 1, reverse -1, otherwise 0. Sample from a monotonic ms clock.
   * Invalid/backwards sample time blocks the current contact sequence.
   */
  sample(at: number): -1 | 0 | 1;
  /** Always releases a known contact, including invalid or cancelled releases. */
  end(id: number, point: TouchGesturePoint, at: number, cancelled?: boolean): TouchLocomotionGesture | undefined;
  /** Neutralize and release all state on blur, hidden, detach or ownership loss. */
  reset(): void;
}

/** No timers, DOM, renderer or game-specific action policy. Independent per host. */
export function createTouchLocomotionGestures(options?: TouchLocomotionGestureOptions): TouchLocomotionGestures;

export type DirectedContact = "touch" | "mouse" | "secondary";
export type DirectedLook = {type:"look";dx:number;dy:number};
export type DirectedAction = DirectedLook | (TouchGesturePoint & {type:"surface"|"interact"|"context"|"rise"|"crouch"|"jump-back"|"about-face"});
export interface DirectedGestures {
  begin(id:number, point:TouchGesturePoint, at:number, kind?:DirectedContact, panel?:boolean):boolean;
  update(id:number, point:TouchGesturePoint, at:number):DirectedLook|undefined;
  sample(at:number):{right:number;forward:number}|undefined;
  end(id:number, point:TouchGesturePoint, at:number, cancelled?:boolean):DirectedAction|undefined;
  reset():void;
}
export function createDirectedGestures():DirectedGestures;

export type CardinalAction = DirectedAction | (TouchGesturePoint & {type:"turn-left"|"turn-right"});
export interface CardinalGestures extends Omit<DirectedGestures,"end"> {
  end(id:number, point:TouchGesturePoint, at:number, cancelled?:boolean):CardinalAction|undefined;
}
export interface CardinalGestureOptions {
  /** Default "down-jump-back" preserves 0.4.0 behavior. Applies only to short
   * secondary vertical strokes, equally for paired touch and right mouse. */
  secondaryVertical?: "down-jump-back" | "up-jump-back";
}
/** Secondary flicks turn left/right; configurable vertical backwards jump and about-face. */
export function createCardinalGestures(options?:CardinalGestureOptions):CardinalGestures;

export interface SteeringGestures extends Omit<CardinalGestures,"sample"> {
  /** Integrate turn (-1 left, +1 right) against simulation time at the host's angular speed. */
  sample(at:number):{forward:1;turn:number}|undefined;
}
/** Cardinal secondary gestures and forward-only primary hold steering. */
export function createSteeringGestures(options?:CardinalGestureOptions):SteeringGestures;
