// Moves drawn by the user (pose sheets, 2 Jan 2027), written as key poses on the shared mannequin: every hero can play them. SB_Feral* is Ricardo's berserk form only.
// A pose: t seconds · p pitch (forward +), y yaw (left +), l lean (right +), s spin around the body's own axis, in degrees
// sp [bend, twist left, side] of the spine · hd [nod, turn left] · la ra arms, ll rl legs: two directions each [out, up, forward] in the body's frame: upper part, lower part
// g 1: the lowest part of the body rests on the floor and the feet stay put, 0: in the air · h extra height · fl fr foot bend (none: flat on the floor, or relaxed in the air) · fi fists [l, r]
import * as THREE from 'three';

const A = { // arms
  guard: [.35, -.85, .3, -.3, .8, .55], down: [.3, -.95, .02, .12, -.95, .28], back: [.4, -.65, -.65, .25, -.85, -.4], wide: [.95, .05, .05, .95, .1, .2], low: [.75, -.6, .15, .7, -.5, .5],
  reach: [.35, -.35, .85, .2, -.15, .95], up: [.45, .85, .15, .05, .98, .1], hug: [.25, -.7, .65, -.5, -.3, .8], floor: [.2, -.93, .3, .08, -1, .05], flex: [.85, .15, .1, .05, .98, .1], hip: [.35, -.9, -.2, .05, -.6, .8],
  claw: [.72, -.68, .2, .3, -.8, .52], knee: [.25, -.75, .6, .05, -.65, .75], over: [.35, .9, .2, -.5, .8, .2], slam: [.12, -.85, .5, -.15, -.95, .25], lie: [.55, -.8, .0, .45, -.85, .1],
}, L = { // legs
  stand: [.14, -1, .05, .08, -1, -.05], fore: [.3, -.8, .5, .12, -.98, -.15], rear: [.35, -.9, -.12, .2, -.85, -.5], squat: [.45, -.4, .8, .1, -.88, -.45], deep: [.5, -.05, .85, .05, -.9, -.42],
  tuck: [.2, .4, .9, .05, -.85, -.5], thrust: [.06, -.75, .65, .03, -.8, .6], kneel: [.18, -.98, .12, .06, -.12, -.99], trail: [.1, -.92, -.38, .06, -.85, -.52], knee: [.12, -.3, .95, .06, -.95, -.3], feral: [.62, -.6, .5, .3, -.93, -.2],
};
const GUARD = { p: 2, sp: [16, -10, 0], hd: [-10, 8], la: A.guard, ra: [.4, -.85, .15, -.3, .85, .45], ll: L.fore, rl: L.rear, fi: [1, 1], g: 1 };
const FERAL = { p: 8, sp: [38, 0, 0], hd: [-36, 0], la: A.claw, ra: A.claw, ll: L.feral, rl: L.feral, fi: [.35, .35], g: 1 };
const STAND = { sp: [3, 0, 0], hd: [0, 0], la: A.down, ra: A.down, ll: L.stand, rl: L.stand, g: 1 };
const AIR = { g: 0, fi: [.3, .3], hd: [0, 0], sp: [0, 0, 0] };
const k = (t, ...o) => Object.assign({ t }, ...o);

// pushing off a wall that stands toward [out to the right, forward]
const wallKick = (r, f) => { const leg = (up, far) => (side) => [r * side * far + .1, up, f * far, r * side * far + .05, up * .6 - .2, f * far]; const R = r > 0 || f > 0, push = R ? 'rl' : 'll', free = R ? 'll' : 'rl', sd = R ? 1 : -1; return [
  k(0, AIR, { p: 12 * f, l: -14 * r, sp: [26, 0, 0], la: A.guard, ra: A.guard, [push]: [r * sd * .75 + .1, .25, f * .8, r * sd * .7, -.6, f * .7], [free]: L.tuck, fi: [1, 1] }),
  k(.1, AIR, { p: -16 * f, l: -22 * r, sp: [4, 0, 0], la: A.wide, ra: A.reach, [push]: leg(-.55, .85)(sd), [free]: L.knee }),
  k(.26, AIR, { p: -8 * f, l: -10 * r, sp: [12, 12 * sd, 0], la: A.wide, ra: A.wide, [push]: L.knee, [free]: L.tuck }),
  k(.5, AIR, { p: 4, l: 0, sp: [10, 0, 0], la: A.low, ra: A.low, [push]: L.trail, [free]: L.knee })]; };

const plunge = (arm, fist) => [ // the dive: knees up, then both heels lead
  k(0, AIR, { p: 4, sp: [10, 0, 0], la: arm, ra: arm, ll: L.knee, rl: L.trail, fi: fist }),
  k(.1, AIR, { p: 8, sp: [34, 0, 0], hd: [-14, 0], la: A.guard, ra: A.guard, ll: L.tuck, rl: L.tuck, fi: fist, h: .1 }),
  k(.22, AIR, { p: -8, sp: [28, 0, 0], hd: [-6, 0], la: A.hip, ra: A.hip, ll: L.thrust, rl: L.thrust, fi: fist }),
  k(.36, AIR, { p: -4, sp: [42, 0, 0], hd: [-12, 0], la: A.back, ra: A.back, ll: L.thrust, rl: L.thrust, fl: 20, fr: 20, fi: fist })];
const plungeLand = (o = {}) => { const fi = o.open ? [0, 0] : [1, 1], low = { p: 34, sp: [50, -16, 0], hd: [-56, 10], la: A.back, ra: A.floor, ll: o.kneel ? L.deep : [.62, .05, .78, .1, -.9, -.42], rl: o.kneel ? [.3, -.85, .35, .1, -.12, -.99] : [.75, .02, .66, .12, -.9, -.42], fi, g: 1, fr: o.kneel ? 50 : undefined }; return [
  k(0, { p: 2, sp: [26, 0, 0], hd: [-14, 0], la: A.low, ra: A.low, ll: [.1, -.95, .3, .06, -.98, -.2], rl: [.1, -.95, .3, .06, -.98, -.2], fi, g: 1 }),
  k(.07, { p: 12, sp: [34, 0, 0], hd: [-24, 0], la: A.low, ra: o.open ? A.low : A.up, ll: L.squat, rl: L.squat, fi, g: 1 }),
  k(.15, low), k(.36, low), k(.62, o.open ? { ...GUARD, la: A.low, ra: A.low, fi } : GUARD)]; };

export const MOVESHEET = {
  Backflip: [ // jumping backwards in the air
    k(0, AIR, { p: 0, sp: [18, 0, 0], la: A.back, ra: A.back, ll: L.knee, rl: L.knee }),
    k(.09, AIR, { p: -28, sp: [-12, 0, 0], hd: [-18, 0], la: A.reach, ra: A.reach, ll: L.stand, rl: L.stand, fi: [1, 1] }),
    k(.19, AIR, { p: -78, sp: [-22, 0, 0], hd: [-24, 0], la: A.up, ra: A.up, ll: L.trail, rl: L.trail, fi: [1, 1] }),
    k(.32, AIR, { p: -165, sp: [34, 0, 0], hd: [10, 0], la: A.hug, ra: A.hug, ll: L.tuck, rl: L.tuck }),
    k(.43, AIR, { p: -238, sp: [6, 0, 0], la: A.flex, ra: A.flex, ll: L.knee, rl: L.knee }),
    k(.56, AIR, { p: -326, sp: [18, 0, 0], hd: [-8, 0], la: A.low, ra: A.low, ll: L.thrust, rl: L.thrust }),
    k(.7, AIR, { p: -360, sp: [22, 0, 0], hd: [-10, 0], la: A.low, ra: A.low, ll: L.squat, rl: L.squat })],
  Somersault: [
    k(0, AIR, { p: 12, sp: [20, 0, 0], la: A.back, ra: A.back, ll: L.trail, rl: L.trail }),
    k(.1, AIR, { p: 38, sp: [6, 0, 0], hd: [-12, 0], la: A.back, ra: A.back, ll: L.trail, rl: L.trail, fi: [1, 1] }),
    k(.22, AIR, { p: 118, sp: [46, 0, 0], hd: [24, 0], la: A.hug, ra: A.hug, ll: L.tuck, rl: L.tuck, fi: [1, 1] }),
    k(.38, AIR, { p: 246, sp: [50, 0, 0], hd: [26, 0], la: A.hug, ra: A.hug, ll: L.tuck, rl: L.tuck, fi: [1, 1] }),
    k(.54, AIR, { p: 348, sp: [28, 0, 0], hd: [0, 0], la: A.low, ra: A.low, ll: L.squat, rl: L.squat }),
    k(.68, AIR, { p: 366, sp: [20, 0, 0], hd: [-8, 0], la: A.low, ra: A.low, ll: L.knee, rl: L.trail })],
  Pirouette: [ // letting go of the cables
    k(0, AIR, { p: 30, y: 0, sp: [-6, 0, 0], hd: [-14, 0], la: A.up, ra: A.up, ll: L.trail, rl: L.trail, fi: [1, 1] }),
    k(.12, AIR, { p: 16, y: 0, sp: [-8, 0, 0], hd: [-10, 0], la: A.flex, ra: A.flex, ll: L.knee, rl: L.trail }),
    k(.26, AIR, { p: 14, y: 80, sp: [-10, 10, 0], hd: [-8, 20], la: A.wide, ra: A.wide, ll: L.knee, rl: L.trail }),
    k(.42, AIR, { p: 14, y: 190, sp: [-10, 10, 0], hd: [-8, 24], la: A.wide, ra: A.wide, ll: L.trail, rl: L.trail }),
    k(.58, AIR, { p: 14, y: 300, sp: [-8, 6, 0], hd: [-8, 20], la: A.wide, ra: A.wide, ll: L.trail, rl: L.trail }),
    k(.72, AIR, { p: 10, y: 356, sp: [-2, 0, 0], hd: [-8, 0], la: A.wide, ra: A.reach, ll: L.knee, rl: L.trail }),
    k(.88, AIR, { p: 4, y: 360, sp: [12, 0, 0], la: A.low, ra: A.reach, ll: L.squat, rl: L.squat })],
  Corkscrew: [ // jumping off the cables
    k(0, AIR, { p: 24, s: 0, sp: [-8, 0, 0], hd: [-16, 0], la: A.back, ra: A.up, ll: L.knee, rl: L.trail, fi: [.3, 1] }),
    k(.13, AIR, { p: 72, s: 0, sp: [-14, 0, 0], hd: [-30, 0], la: A.wide, ra: A.wide, ll: L.trail, rl: L.trail }),
    k(.27, AIR, { p: 104, s: 105, sp: [6, 24, 0], hd: [0, 20], la: A.up, ra: A.low, ll: L.trail, rl: L.knee }),
    k(.41, AIR, { p: 178, s: 205, sp: [-6, 16, 0], hd: [0, 10], la: A.wide, ra: A.wide, ll: L.knee, rl: L.trail }),
    k(.56, AIR, { p: 292, s: 318, sp: [30, 8, 0], hd: [0, 0], la: A.wide, ra: A.low, ll: L.tuck, rl: L.squat }),
    k(.7, AIR, { p: 352, s: 360, sp: [12, 0, 0], hd: [-6, 0], la: A.wide, ra: A.wide, ll: L.thrust, rl: L.knee }),
    k(.84, AIR, { p: 364, s: 360, sp: [18, 0, 0], hd: [-10, 0], la: A.low, ra: A.low, ll: L.knee, rl: L.trail })],
  AerialCombo: [ // the long one, for jumping off the cables high up: back roll, dive, then a tight spin
    k(0, AIR, { p: 22, y: 0, sp: [-8, 0, 0], hd: [-14, 0], la: A.back, ra: A.up, ll: L.knee, rl: L.trail, fi: [.3, 1] }),
    k(.13, AIR, { p: 0, y: 0, sp: [34, 0, 0], hd: [8, 0], la: A.hug, ra: A.reach, ll: L.tuck, rl: L.tuck }),
    k(.27, AIR, { p: -88, y: 0, sp: [30, 0, 0], hd: [6, 0], la: A.hug, ra: A.low, ll: L.tuck, rl: L.squat }),
    k(.43, AIR, { p: -186, y: 0, sp: [-10, 0, 0], hd: [-10, 0], la: A.wide, ra: A.wide, ll: L.stand, rl: L.stand }),
    k(.6, AIR, { p: -322, y: 0, sp: [-10, -14, 0], hd: [-12, 0], la: A.wide, ra: A.low, ll: L.trail, rl: L.trail }),
    k(.74, AIR, { p: -352, y: 130, sp: [26, 0, 0], hd: [8, 0], la: A.guard, ra: A.guard, ll: L.tuck, rl: L.tuck, fi: [1, 1] }),
    k(.9, AIR, { p: -356, y: 290, sp: [24, 0, 0], hd: [6, 0], la: A.guard, ra: A.guard, ll: L.tuck, rl: L.squat, fi: [1, 1] }),
    k(1.06, AIR, { p: -356, y: 360, sp: [14, 0, 0], hd: [-8, 0], la: A.wide, ra: A.wide, ll: L.knee, rl: L.stand })],
  WallKickF: wallKick(0, 1), WallKickR: wallKick(1, 0), WallKickL: wallKick(-1, 0),
  Guard_Loop: [k(0, GUARD), k(.7, GUARD, { sp: [20, -8, 0], hd: [-14, 6], la: [.38, -.85, .34, -.28, .78, .58], ll: [.32, -.76, .55, .12, -.98, -.2], rl: [.36, -.86, -.06, .2, -.84, -.55] }), k(1.4, GUARD)],
  Plunge: plunge(A.guard, [1, 1]), PlungeOpen: plunge(A.wide, [0, 0]),
  PlungeLand: plungeLand(), PlungeLandKneel: plungeLand({ kneel: 1 }), PlungeLandOpen: plungeLand({ open: 1 }),
  DeathBack: [
    k(0, STAND, { sp: [6, 0, 0], la: A.guard, ra: A.guard, fi: [1, 1] }),
    k(.12, { p: -12, sp: [-14, 0, 0], hd: [-16, 0], la: A.low, ra: A.low, ll: L.fore, rl: L.rear, g: 1 }),
    k(.28, { p: -32, sp: [-16, 0, 0], hd: [-18, 0], la: A.low, ra: A.back, ll: L.squat, rl: L.squat, fl: 8, fr: 8, g: 1 }),
    k(.44, { p: -56, sp: [8, 0, 0], hd: [0, 0], la: A.reach, ra: A.low, ll: [.2, .1, .95, .1, -.35, .9], rl: [.3, -.25, .9, .1, -.5, .8], fl: 0, fr: 0, g: 1, h: .1 }),
    k(.6, { p: -62, sp: [20, 0, 0], hd: [8, 0], la: A.reach, ra: A.low, ll: [.25, .45, .85, .1, -.75, .6], rl: [.35, .15, .9, .1, -.75, .6], fl: 0, fr: 0, g: 1 }),
    k(.78, { p: -84, sp: [4, 0, 0], hd: [-4, 6], la: A.low, ra: A.lie, ll: [.25, -.75, .62, .1, -.95, -.1], rl: [.3, -.95, .2, .2, -.97, .05], fl: 0, fr: 0, g: 1 }),
    k(1, { p: -90, sp: [0, 0, 0], hd: [-4, 12], la: [.75, -.65, -.06, .6, -.75, .05], ra: A.lie, ll: [.25, -.96, .04, .2, -.97, .02], rl: [.28, -.96, .04, .22, -.97, .02], fl: 0, fr: 0, fi: [.3, .5], g: 1 })],
  DeathFwd: [
    k(0, STAND, { sp: [6, 0, 0], la: A.guard, ra: A.guard, fi: [1, 1] }),
    k(.16, { p: 6, sp: [34, -8, 0], hd: [14, 0], la: A.low, ra: A.hip, ll: L.fore, rl: L.rear, g: 1 }),
    k(.34, { p: 4, sp: [36, -6, 0], hd: [20, 0], la: A.reach, ra: A.knee, ll: L.squat, rl: [.2, -.85, .35, .06, -.45, -.88], fr: 40, g: 1 }),
    k(.52, { p: 0, sp: [26, 0, 0], hd: [30, 0], la: A.knee, ra: A.knee, ll: L.kneel, rl: L.kneel, fl: 70, fr: 70, g: 1 }),
    k(.72, { p: 22, sp: [34, 0, 0], hd: [6, 0], la: A.reach, ra: A.reach, ll: [.18, -.9, .4, .06, -.2, -.97], rl: [.18, -.9, .4, .06, -.2, -.97], fl: 70, fr: 70, g: 1 }),
    k(.92, { p: 62, sp: [26, 0, 0], hd: [0, 20], la: [.5, -.1, .85, -.3, .5, .8], ra: [.5, -.2, .85, 0, .3, .95], ll: [.2, -.7, .7, .1, -.7, -.7], rl: [.2, -.8, .55, .1, -.8, -.6], fl: 60, fr: 60, g: 1 }),
    k(1.15, { p: 84, s: 8, sp: [6, 0, 0], hd: [-4, 30], la: [.75, .6, .1, -.6, .8, .08], ra: [.75, -.6, .1, .45, .85, .1], ll: [.55, -.8, .2, .05, -1, -.05], rl: [.15, -1, .02, .1, -1, 0], fl: 50, fr: 50, g: 1 }),
    k(1.35, { p: 88, s: 10, sp: [3, 0, 0], hd: [-2, 34], la: [.75, .6, .1, -.6, .8, .08], ra: [.75, -.6, .1, .45, .85, .1], ll: [.55, -.8, .2, .05, -1, -.05], rl: [.15, -1, .02, .1, -1, 0], fl: 50, fr: 50, g: 1 })],
  GetUpBack: [
    k(0, { p: -90, sp: [4, 0, 0], hd: [6, 0], la: A.lie, ra: A.lie, ll: [.2, -.3, .95, .1, -.75, -.65], rl: [.2, -.3, .95, .1, -.75, -.65], g: 1 }),
    k(.16, { p: -58, l: 8, sp: [34, 14, 0], hd: [0, -10], la: A.knee, ra: [.5, -.65, -.55, .3, -.9, .3], ll: [.15, .3, .9, .1, -.85, -.1], rl: [.5, .3, .75, -.3, -.75, .3], g: 1 }),
    k(.34, { p: 34, s: 0, sp: [26, 10, 0], hd: [-28, 0], la: A.floor, ra: A.floor, ll: [.3, -.5, .8, .1, -.65, -.75], rl: [.2, -.9, .2, .1, -.3, -.95], fl: 40, fr: 60, g: 1 }),
    k(.48, { p: 24, sp: [32, 0, 0], hd: [-34, 0], la: A.knee, ra: A.floor, ll: [.25, -.2, .95, .08, -.98, -.25], rl: [.2, -.95, .2, .06, -.15, -.98], fr: 60, g: 1 }),
    k(.6, { p: 4, sp: [20, 0, 0], hd: [-18, 0], la: A.knee, ra: A.floor, ll: [.25, -.15, .97, .08, -1, -.05], rl: L.kneel, fr: 60, g: 1 }),
    k(.74, { p: 10, sp: [36, 0, 0], hd: [-30, 0], la: A.knee, ra: A.back, ll: L.squat, rl: [.25, -.95, -.15, .1, -.6, -.78], fr: 35, g: 1 }),
    k(.86, { p: 8, sp: [30, 0, 0], hd: [-26, 0], la: A.knee, ra: A.low, ll: L.fore, rl: L.fore, fi: [1, 1], g: 1 }),
    k(1.05, STAND, { la: A.hip, ra: A.hip, fi: [1, 1] })],
  GetUpFront: [
    k(0, { p: 88, sp: [0, 0, 0], hd: [-8, 14], la: [.75, .45, .45, -.3, .9, .2], ra: [.75, .45, .45, -.3, .9, .2], ll: [.15, -1, 0, .1, -1, 0], rl: [.2, -1, 0, .1, -1, 0], fl: 70, fr: 70, g: 1 }),
    k(.14, { p: 76, sp: [-14, 0, 0], hd: [-34, 0], la: [.65, -.2, .6, -.05, .25, .95], ra: [.65, -.2, .6, -.05, .25, .95], ll: [.15, -.98, -.15, .1, -1, -.05], rl: [.2, -.98, -.15, .1, -1, -.05], fl: 70, fr: 70, g: 1 }),
    k(.3, { p: 56, sp: [-40, 0, 0], hd: [-30, 0], la: [.25, -.45, .85, .1, -.3, .95], ra: [.25, -.45, .85, .1, -.3, .95], ll: [.15, -.92, -.38, .1, -.92, -.38], rl: [.2, -.92, -.38, .1, -.92, -.38], fl: 70, fr: 70, g: 1 }),
    k(.46, { p: 52, sp: [22, 0, 0], hd: [-16, 0], la: [.2, -.5, .85, .08, -.55, .83], ra: [.2, -.5, .85, .08, -.55, .83], ll: [.2, -.55, .8, .06, -.78, -.6], rl: [.2, -.55, .8, .06, -.78, -.6], fl: 50, fr: 50, g: 1 }),
    k(.6, { p: 20, sp: [26, 0, 0], hd: [-26, 0], la: A.floor, ra: A.knee, ll: [.25, -.3, .92, .08, -.95, -.3], rl: L.kneel, fr: 60, g: 1 }),
    k(.72, { p: 8, sp: [24, 0, 0], hd: [-24, 0], la: A.knee, ra: A.floor, ll: [.25, -.15, .97, .08, -1, -.1], rl: L.kneel, fr: 60, g: 1 }),
    k(.88, { p: 10, sp: [32, 0, 0], hd: [-28, 0], la: A.low, ra: A.low, ll: L.squat, rl: L.squat, fi: [1, 1], g: 1 }),
    k(1.08, GUARD)],
  Knockdown: [ // thrown down by a big hit and straight back up
    k(0, GUARD),
    k(.1, { p: -24, sp: [-16, 0, 0], hd: [-22, 0], la: A.reach, ra: A.back, ll: L.squat, rl: L.squat, fl: 10, g: 1 }),
    k(.26, { p: -24, l: 10, sp: [30, 18, 0], hd: [6, -6], la: A.reach, ra: [.55, -.75, -.4, .2, -.97, -.1], ll: [.25, .45, .85, .1, -.95, .1], rl: [.5, .35, .85, .1, -.05, 1], fr: 0, g: 1 }),
    k(.42, { p: 20, sp: [36, -8, 0], hd: [-10, 0], la: A.wide, ra: A.floor, ll: [.3, -.15, .95, .1, -1, -.1], rl: L.kneel, fr: 60, g: 1 }),
    k(.55, { p: 20, sp: [40, 0, 0], hd: [-42, 0], la: A.knee, ra: A.floor, ll: L.deep, rl: L.deep, g: 1 }),
    k(.7, { p: 14, sp: [34, -8, 0], hd: [-34, 0], la: A.low, ra: A.back, ll: L.fore, rl: L.rear, fi: [1, 1], g: 1 }),
    k(.86, GUARD)],
  // ---- berserk
  Feral_Loop: [k(0, FERAL), k(.55, FERAL, { p: 11, sp: [43, 3, 0], hd: [-42, -3], la: [.76, -.65, .22, .36, -.74, .58], ra: [.76, -.65, .22, .36, -.74, .58], ll: [.64, -.54, .55, .3, -.93, -.24], rl: [.64, -.54, .55, .3, -.93, -.24] }), k(1.1, FERAL)],
  FeralCombo: [
    k(0, FERAL),
    k(.14, { p: 8, y: -24, sp: [22, -36, 0], hd: [-18, 46], la: A.low, ra: [.75, .1, -.65, .25, -.3, .9], ll: L.feral, rl: L.feral, fi: [.3, 1], g: 1 }),
    k(.26, { p: 12, y: 26, sp: [14, 44, 0], hd: [-16, -50], la: A.hip, ra: [.05, .08, 1, -.02, .08, 1], ll: [.5, -.55, .66, .2, -.97, -.1], rl: [.5, -.78, -.35, .3, -.85, -.4], fi: [.6, 1], g: 1 }),
    k(.36, { p: 13, y: 28, sp: [14, 48, 0], hd: [-16, -52], la: A.hip, ra: [.02, .08, 1, -.02, .06, 1], ll: [.5, -.55, .66, .2, -.97, -.1], rl: [.5, -.78, -.35, .3, -.85, -.4], fi: [1, 1], g: 1 }),
    k(.52, { p: 8, y: 20, sp: [24, 30, 0], hd: [-18, -32], la: [.85, .1, -.5, .6, .2, .75], ra: A.guard, ll: L.feral, rl: L.feral, fi: [1, 1], g: 1 }),
    k(.66, { p: 10, y: -18, sp: [14, -38, 0], hd: [-14, 40], la: [.5, .35, .8, -.5, .1, .85], ra: A.guard, ll: L.feral, rl: L.feral, fi: [1, 1], g: 1 }),
    k(.78, { p: 10, y: -26, sp: [20, -46, 0], hd: [-16, 46], la: [-.1, .1, .98, -.75, -.1, .6], ra: [.8, .05, -.6, .5, -.1, .8], ll: L.feral, rl: L.feral, fi: [1, 1], g: 1 }),
    k(.94, { p: 14, y: 24, sp: [26, 46, 0], hd: [-22, -44], la: A.hip, ra: [.1, -.05, 1, -.5, -.2, .85], ll: [.5, -.55, .66, .2, -.97, -.1], rl: [.5, -.78, -.35, .3, -.85, -.4], fi: [1, 1], g: 1 }),
    k(1.06, { p: 14, y: 32, sp: [30, 54, 0], hd: [-24, -50], la: A.hip, ra: [-.4, -.15, .9, -.9, -.2, .4], ll: L.feral, rl: L.feral, fi: [1, 1], g: 1 }),
    k(1.3, FERAL)],
  FeralSlam: [
    k(0, FERAL),
    k(.1, { p: 16, sp: [44, 0, 0], hd: [-36, 0], la: A.knee, ra: A.slam, ll: L.squat, rl: L.squat, fi: [1, 1], g: 1 }),
    k(.22, { p: 2, sp: [4, 0, 0], hd: [-16, 0], la: [.3, -.6, .75, -.75, 0, .65], ra: [.3, -.6, .75, -.75, 0, .65], ll: L.feral, rl: L.feral, fi: [1, 1], g: 1 }),
    k(.36, { p: -6, sp: [-20, 0, 0], hd: [-14, 0], la: A.over, ra: A.over, ll: L.feral, rl: L.feral, fi: [1, 1], g: 1 }),
    k(.44, { p: 14, sp: [36, 0, 0], hd: [-26, 0], la: [.15, -.35, .92, -.25, -.55, .8], ra: [.15, -.35, .92, -.25, -.55, .8], ll: L.feral, rl: L.feral, fi: [1, 1], g: 1 }),
    k(.5, { p: 32, sp: [52, 0, 0], hd: [-46, 0], la: A.slam, ra: A.slam, ll: [.65, -.1, .7, .1, -.9, -.4], rl: [.65, -.1, .7, .1, -.9, -.4], fi: [1, 1], g: 1 }),
    k(.74, { p: 32, sp: [50, 0, 0], hd: [-54, 0], la: A.slam, ra: A.slam, ll: [.65, -.1, .7, .1, -.9, -.4], rl: [.65, -.1, .7, .1, -.9, -.4], fi: [1, 1], g: 1 }),
    k(1, FERAL)],
  FeralLeap: [ // berserk dive: both fists up, then the whole body behind them
    k(0, AIR, { p: 12, sp: [20, 0, 0], hd: [-16, 0], la: A.claw, ra: A.claw, ll: L.knee, rl: L.squat }),
    k(.14, AIR, { p: -8, sp: [-14, 0, 0], hd: [-10, 0], la: A.flex, ra: A.flex, ll: L.tuck, rl: L.tuck, fi: [1, 1] }),
    k(.26, AIR, { p: 52, sp: [36, 0, 0], hd: [-40, 0], la: [.25, -.3, .9, 0, -.5, .85], ra: [.25, -.3, .9, 0, -.5, .85], ll: L.trail, rl: L.squat, fi: [1, 1] }),
    k(.36, AIR, { p: 56, sp: [40, 0, 0], hd: [-46, 0], la: [.25, -.4, .88, 0, -.5, .85], ra: [.25, -.4, .88, 0, -.5, .85], ll: L.trail, rl: L.trail, fi: [1, 1] })],
  FeralLeapLand: [
    k(0, { p: 34, sp: [52, 0, 0], hd: [-46, 0], la: [.35, -.85, .4, .2, -.97, .1], ra: [.35, -.85, .4, .2, -.97, .1], ll: [.65, -.15, .7, .1, -.9, -.4], rl: [.65, -.15, .7, .1, -.9, -.4], fi: [1, 1], g: 1 }),
    k(.34, { p: 32, sp: [50, 0, 0], hd: [-54, 0], la: [.35, -.85, .4, .2, -.97, .1], ra: [.35, -.85, .4, .2, -.97, .1], ll: [.65, -.15, .7, .1, -.9, -.4], rl: [.65, -.15, .7, .1, -.9, -.4], fi: [1, 1], g: 1 }),
    k(.62, FERAL)],
  FeralLunge: [
    k(0, { p: 16, sp: [42, 0, 0], hd: [-38, 0], la: A.claw, ra: A.claw, ll: L.squat, rl: L.squat, fi: [.5, .5], g: 1 }),
    k(.1, { p: 34, sp: [14, -24, 0], hd: [-32, 20], la: A.guard, ra: A.back, ll: L.knee, rl: [.2, -.85, -.45, .1, -.8, -.6], fi: [1, 1], g: 1, fr: 20 }),
    k(.2, { p: 38, sp: [6, -40, 0], hd: [-34, 36], la: [.1, .25, .97, 0, .25, .97], ra: A.back, ll: L.knee, rl: L.trail, fi: [1, 1], g: 0 }),
    k(.34, { p: 30, sp: [46, 34, 0], hd: [-44, -20], la: [.75, .1, -.65, .5, .1, -.3], ra: A.slam, ll: [.55, -.1, .8, .1, -.9, -.42], rl: [.35, -.85, -.3, .15, -.7, -.7], fr: 30, fi: [1, 1], g: 1 }),
    k(.5, { p: 26, sp: [46, 20, 0], hd: [-44, -12], la: A.claw, ra: A.slam, ll: L.squat, rl: [.6, -.35, .65, .1, -.9, -.42], fi: [1, 1], g: 1 }),
    k(.64, { p: 14, sp: [40, 6, 0], hd: [-36, 0], la: A.claw, ra: A.claw, ll: L.feral, rl: L.feral, fi: [1, 1], g: 1 }),
    k(.78, FERAL)],
};

const SIDE = ['l', 'r'], SCALARS = ['p', 'y', 'l', 's', 'h', 'g'], LISTS = ['sp', 'hd', 'la', 'ra', 'll', 'rl', 'fi'];
const DEF = { sp: [0, 0, 0], hd: [0, 0], fi: [0, 0] };
// rt: the game's T-pose reference { bones, restW, pelvis, pelvisW } · fwd: +1 if the mannequin looks at +z · fists / open: clips whose first frame gives the finger poses
export function bakeMoves(rt, fwd, fists, open) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), D = Math.PI / 180, FPS = 30;
  const F = V(0, 0, fwd), UP = V(0, 1, 0), R = V().crossVectors(F, UP), PITCH = V().crossVectors(UP, F), LEAN = V().crossVectors(UP, R), B = Object.fromEntries(rt.bones.map((b) => [b.name, b])), rest = (n) => rt.restW.get(B[n]);
  const pos0 = Object.fromEntries(rt.bones.map((b) => [b.name, b.getWorldPosition(V())])), dir0 = (a, b) => pos0[b].clone().sub(pos0[a]).normalize();
  const rot = (ax, deg) => Q().setFromAxisAngle(ax, deg * D), basis = (d, h) => { const x = V().crossVectors(d, h).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, V().crossVectors(x, d), x)); };
  const at = (v, i, side, q) => V().addScaledVector(R, v[i] * side).addScaledVector(UP, v[i + 1]).addScaledVector(F, v[i + 2]).normalize().applyQuaternion(q);
  const fingers = rt.bones.filter((b) => /^(thumb|index|middle|ring|pinky)_0/.test(b.name)), first = (clip, n) => { const t = clip.tracks.find((t) => t.name === n + '.quaternion'); return t ? Q().fromArray(t.values) : B[n].quaternion.clone(); };
  const fq = fingers.map((b) => [b.name, first(open, b.name), first(fists, b.name), b.name.endsWith('_l') ? 0 : 1]);
  // what may touch the floor, and how high its joint sits when it does
  const touch = { foot_l: pos0.foot_l.y, foot_r: pos0.foot_r.y, ball_l: pos0.ball_l.y, ball_r: pos0.ball_r.y, hand_l: .07, hand_r: .07, calf_l: .07, calf_r: .07, lowerarm_l: .06, lowerarm_r: .06, pelvis: .13, spine_03: .14, Head: .1, thigh_l: .11, thigh_r: .11 };
  const shown = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', ...SIDE.flatMap((s) => ['clavicle_', 'upperarm_', 'lowerarm_', 'hand_', 'thigh_', 'calf_', 'foot_', 'ball_'].map((n) => n + s))];
  function solve(k) { // world rotations of the body, then where the floor puts it
    const w = {}, root = rot(UP, k.y).multiply(rot(PITCH, k.p)).multiply(rot(LEAN, k.l)).multiply(rot(UP, k.s));
    const spine = (f) => root.clone().multiply(rot(UP, k.sp[1] * f)).multiply(rot(PITCH, k.sp[0] * f)).multiply(rot(LEAN, k.sp[2] * f)), set = (n, q) => { w[n] = q.clone().multiply(rest(n)); };
    set('pelvis', root); set('spine_01', spine(.3)); set('spine_02', spine(.65)); const chest = spine(1); set('spine_03', chest);
    const head = (f) => chest.clone().multiply(rot(UP, k.hd[1] * f)).multiply(rot(PITCH, k.hd[0] * f)); set('neck_01', head(.45)); set('Head', head(1));
    SIDE.forEach((s, i) => {
      const side = i ? 1 : -1, limb = (v, a, b, c, base, h0) => { // both parts turn about the hinge of the elbow or knee; a straight limb has none, so it keeps the one it had at rest
        const u = at(v, 0, side, root), f = at(v, 3, side, root), d1 = dir0(a, b), d2 = dir0(b, c), keep = h0.clone().applyQuaternion(Q().setFromUnitVectors(d1.clone().applyQuaternion(base), u).multiply(base)), h = V().crossVectors(u, f), m = Math.min(1, h.length() * 3);
        h.normalize().multiplyScalar(m).addScaledVector(keep, 1 - m + .01).normalize();
        const turn = (n, d, to) => { w[n] = basis(to, h).multiply(basis(d, h0).invert()).multiply(rest(n)); }; turn(a, d1, u); turn(b, d2, f);
      };
      set('clavicle_' + s, chest);
      limb(i ? k.ra : k.la, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, chest, V().crossVectors(dir0('upperarm_' + s, 'lowerarm_' + s), F).normalize());
      limb(i ? k.rl : k.ll, 'thigh_' + s, 'calf_' + s, 'foot_' + s, root, V().crossVectors(UP.clone().negate(), F.clone().negate()).normalize());
      const fore = w['lowerarm_' + s].clone().multiply(rest('lowerarm_' + s).clone().invert()), shin = w['calf_' + s].clone().multiply(rest('calf_' + s).clone().invert()); set('hand_' + s, fore);
      const bend = i ? k.fr : k.fl, flat = rot(UP, k.y + k.s), foot = bend === undefined ? (k.g > .5 ? flat : shin.multiply(rot(PITCH, 18))) : shin.multiply(rot(PITCH, bend)); set('foot_' + s, foot); set('ball_' + s, foot);
    });
    for (const n of shown) { const b = B[n], pq = w[b.parent.name] || rt.restW.get(b.parent); b.quaternion.copy(pq.clone().invert().multiply(w[n])); }
    rt.pelvis.position.copy(rt.pelvisLocal); rt.pelvis.updateWorldMatrix(true, true);
    const p = V(); let low = 9; for (const n in touch) low = Math.min(low, B[n].getWorldPosition(p).y - touch[n]);
    const mid = B.foot_l.getWorldPosition(V()).add(B.foot_r.getWorldPosition(p)).multiplyScalar(.5).sub(pos0.foot_l.clone().add(pos0.foot_r).multiplyScalar(.5));
    return { q: shown.map((n) => B[n].quaternion.clone()), low, mid };
  }
  const clips = [], kept = rt.bones.map((b) => b.quaternion.clone());
  for (const name in MOVESHEET) {
    const keys = MOVESHEET[name].map((o) => { const c = { t: o.t, fl: o.fl, fr: o.fr }; for (const n of SCALARS) c[n] = o[n] ?? 0; for (const n of LISTS) c[n] = o[n] ?? DEF[n]; return c; }), dur = keys.at(-1).t, n = Math.round(dur * FPS), times = [], val = shown.map(() => []), pel = [], fin = fq.map(() => []);
    // smooth curves through the poses; the slope at a pose follows its neighbours, and is flat at a turning point so nothing overshoots
    const curve = (g, i, u) => { const a = keys[i], b = keys[i + 1], h = b.t - a.t, sl = (j) => { const c = keys[j], p = keys[j - 1], q = keys[j + 1]; if (!p || !q) return 0; const d0 = (g(c) - g(p)) / (c.t - p.t), d1 = (g(q) - g(c)) / (q.t - c.t); return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1); }; const u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * g(a) + (u3 - 2 * u2 + u) * h * sl(i) + (3 * u2 - 2 * u3) * g(b) + (u3 - u2) * h * sl(i + 1); };
    // the feet belong to the pose they come from, so each pose's feet are solved apart and blended
    for (let f = 0; f <= n; f++) {
      const t = f / n * dur; let i = 0; while (i < keys.length - 2 && keys[i + 1].t <= t) i++; const u = Math.min(1, (t - keys[i].t) / (keys[i + 1].t - keys[i].t)), K = {}; times.push(t);
      for (const m of SCALARS) K[m] = curve((o) => o[m], i, u); for (const m of LISTS) K[m] = keys[i][m].map((_, j) => curve((o) => o[m][j], i, u));
      const one = (o) => solve({ ...K, g: o.g, fl: o.fl, fr: o.fr }), a = one(keys[i]), e = u * u * (3 - 2 * u), b = one(keys[i + 1]); shown.forEach((m, j) => { const q = a.q[j].slerp(b.q[j], e); q.toArray(val[j], val[j].length); });
      const lerp = (x, y) => x + (y - x) * e, up = K.h - lerp(a.low, b.low) * K.g, w = rt.pelvisW.clone(); w.y += up; w.x -= lerp(a.mid.x, b.mid.x) * K.g; w.z -= lerp(a.mid.z, b.mid.z) * K.g; rt.pelvis.parent.worldToLocal(w).toArray(pel, pel.length);
      fq.forEach(([, o, c, s], j) => o.clone().slerp(c, Math.max(0, Math.min(1, K.fi[s]))).toArray(fin[j], fin[j].length));
    }
    const qt = (b, v) => { for (let i = 4; i < v.length; i += 4) if (v[i] * v[i - 4] + v[i + 1] * v[i - 3] + v[i + 2] * v[i - 2] + v[i + 3] * v[i - 1] < 0) for (let j = 0; j < 4; j++) v[i + j] *= -1; return new THREE.QuaternionKeyframeTrack(b + '.quaternion', times, v); };
    clips.push(new THREE.AnimationClip('SB_' + name, dur, [...shown.map((b, j) => qt(b, val[j])), ...fq.map(([b], j) => qt(b, fin[j])), new THREE.VectorKeyframeTrack('pelvis.position', times, pel)]));
  }
  rt.bones.forEach((b, i) => b.quaternion.copy(kept[i])); rt.pelvis.position.copy(rt.pelvisLocal); rt.pelvis.updateWorldMatrix(true, true); return clips;
}
