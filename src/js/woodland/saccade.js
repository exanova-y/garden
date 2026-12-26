// How a goose moves. Birds hold the head dead still, to see, and turn it in jumps
// (saccades); the loops that come with the model drift from pose to pose instead. So
// a loop is only looked at now and then: the bird takes the pose it finds there
// quickly and holds it until the next look. Between, it now and then rattles its
// feathers into place or wags its tail.
//
// Timed from footage on Wikimedia Commons, frame by frame: "Canada goose (Branta
// canadensis) family" (head still from 6.1 to 10.1 s, turned by 10.35 s), "Canada geese
// at Kaiserteich 2021" (grazing; head raised in 0.4 s) and "Canada geese courtship
// ritual and mating" (tail shaken some seven times a second at 47.3 s).
import { Quaternion, Vector3 } from 'three'

const DEGREE = Math.PI / 180
/**
 * Seconds a pose is held, least and most; degrees the head turns to either side, least and
 * most; and degrees the neck leans, from drawn up to thrust ahead. In a threat the whole neck
 * is laid forward by `low` degrees, a little more or less at each look, which pumps the head,
 * and the wings stand `open` degrees off the body. One that `flows` follows its loop.
 */
const MANNERS = {
  resting: { hold: [2, 11], gaze: [14, 68], lean: [-6, 34], shakes: true },
  busy: { hold: [0.3, 2.2], shakes: true }, // grazing and preening
  asleep: { flows: true }, // breathes on as the loop does
  threatening: { hold: [0.35, 1.3], low: [52, 68], open: 20 },
  // The run lays the neck out by itself, down to the grass: this brings it up again.
  charging: { flows: true, low: [-16, -16], open: 42 },
  walking: { flows: true },
}
// Seconds for the head to turn: `least`, and more the further it goes, at `speed` degrees a second.
const HEAD = { least: 0.12, most: 0.38, speed: 420 }
const FLOW = 0.25 // seconds to fall in with a loop from the pose held before it
const BODY = 0.42 // seconds for the rest of the bird, which is heavier, to follow
const BEAT = 7 // shakes a second
const EVERY = [7, 24] // seconds between one rattle or wag and the next
const RATTLE = { seconds: 1.15, whole: 0.45 } // `whole`: the share that take the body, not the tail alone
const WAG = 0.55 // seconds
const NECK = /_(Neck\d?|Head|Ponytail1)$/
// How far up the neck a glance and a lean have come by each of its bones: the lean bends the
// neck low down and is undone above, so the head is carried level and only its place changes; `low` lays it all out ahead.
const CARRY = [
  { part: /_Neck$/, gaze: 0, lean: 0.6, low: 0.6 },
  { part: /_Neck1$/, gaze: 0, lean: 1, low: 1 },
  { part: /_Neck2$/, gaze: 0.1, lean: 0.9, low: 1 },
  { part: /_Neck3$/, gaze: 0.35, lean: 0.5, low: 0.9 },
  { part: /_Neck4$/, gaze: 0.65, lean: 0.1, low: 0.6 },
  { part: /_Head$/, gaze: 1, lean: 0, low: 0.1 },
]

const [ACROSS, UP, AHEAD] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)]
// Degrees each part swings in a rattle, about which axis of the bird, how far behind the
// spine in the beat, and when in the rattle it is strongest: it runs from head to tail.
const SWINGS = [
  { part: /_Spine$/, axis: AHEAD, by: 6, lag: 0, peak: 0.5 },
  { part: /_Neck$/, axis: AHEAD, by: -4, lag: 0.3, peak: 0.45 }, // keeps the neck from being flung
  { part: /_Neck3$/, axis: UP, by: 7, lag: 0.8, peak: 0.25 },
  { part: /_Head$/, axis: AHEAD, by: 13, lag: 1.2, peak: 0.25 },
  { part: /_L_UpperArm$/, axis: AHEAD, by: 3, lag: 0.9, peak: 0.55, open: 5 },
  { part: /_R_UpperArm$/, axis: AHEAD, by: 3, lag: 0.9, peak: 0.55, open: -5 },
  { part: /_Tail$/, axis: UP, by: 18, lag: 1.6, peak: 0.75, wags: true },
]

const between = ([low, high], share) => low + (high - low) * share
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
/** From 0 to 1, starting and stopping at rest. */
const ease = (t) => (t >= 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10))
const turned = new Quaternion()
const about = (axis, degrees) => new Quaternion().setFromAxisAngle(axis, degrees * DEGREE)

/** `by`, a rotation in the bird's own frame, as one of a bone whose parent stands at `parent` there. */
const within = (parent, by) => parent.clone().conjugate().multiply(by).multiply(parent)

export class Saccades {
  /**
   * `body` is the bird drawn and `ghost` a copy of it that `play(seconds)` moves on along
   * its loop; `random` gives numbers from 0 to 1.
   */
  constructor(body, ghost, play, random, manner = 'resting') {
    this.play = play
    this.ghost = ghost
    this.random = random
    this.manner = MANNERS[manner]
    const listed = (root) => {
      const parts = []
      root.traverse((part) => part !== root && !part.isMesh && parts.push(part))
      return parts
    }
    const sources = listed(ghost)
    this.bones = listed(body).map((bone, i) => ({
      bone,
      source: sources[i],
      neck: NECK.test(bone.name),
      carry: CARRY.findIndex(({ part }) => part.test(bone.name)),
      swing: SWINGS.find(({ part }) => part.test(bone.name)),
      parent: new Quaternion(), // in the bird's frame, for the pose being taken
      from: { turn: bone.quaternion.clone(), at: bone.position.clone() },
      now: { turn: bone.quaternion.clone(), at: bone.position.clone() },
      to: { turn: bone.quaternion.clone(), at: bone.position.clone() },
    }))
    this.gaze = 0
    this.set = false // whether it has set out from the pose of the manner before
    this.unplayed = 0
    this.shake = null
    this.rest = between(EVERY, random())
    this.take()
    this.moved = BODY
    this.pose()
    // Birds that arrive together do not turn together.
    this.wait = this.manner.flows ? 0 : between(this.manner.hold, random())
  }

  /** Takes up another manner (MANNERS), at once. */
  behave(manner) {
    if (this.manner === MANNERS[manner]) return
    this.manner = MANNERS[manner]
    this.shake = null
    this.wait = 0
    this.set = false
  }

  /** Looks at the loop and sets out for the pose there; `toward` is a way to look, radians from ahead. */
  take(toward) {
    this.play(this.unplayed)
    this.unplayed = 0
    this.ghost.updateMatrixWorld(true)
    const { flows, low, open } = this.manner
    let lean = 0
    const laid = low ? between(low, this.random()) : 0
    if (toward !== undefined) this.gaze = clamp(toward / DEGREE, -95, 95)
    else if (this.manner.gaze) {
      // To the other side as a rule: a small correction would read as the old drift.
      const side = (this.random() < 0.75 ? -1 : 1) * Math.sign(this.gaze || 1)
      this.gaze = side * between(this.manner.gaze, this.random())
      lean = between(this.manner.lean, this.random() ** 2)
    } else this.gaze = 0
    // The whole turn each neck bone has made, in the bird's frame.
    const made = CARRY.map((share) => about(UP, share.gaze * this.gaze).multiply(about(ACROSS, share.lean * lean + share.low * laid)))
    let angle = 0
    const leaves = !flows || !this.set
    for (const { source, neck, carry, swing, parent, from, now, to } of this.bones) {
      if (leaves) {
        from.turn.copy(now.turn)
        from.at.copy(now.at)
      }
      source.parent.getWorldQuaternion(parent)
      to.turn.copy(source.quaternion)
      to.at.copy(source.position)
      if (carry >= 0) {
        // Its own part of that: what the bone below it has not made already.
        const own = carry ? made[carry - 1].clone().conjugate().multiply(made[carry]) : made[0]
        to.turn.premultiply(within(parent, own))
      }
      if (open && swing?.open) to.turn.premultiply(within(parent, about(AHEAD, Math.sign(swing.open) * open)))
      if (neck) angle += from.turn.angleTo(to.turn)
    }
    this.turning = clamp(HEAD.least + angle / DEGREE / HEAD.speed, HEAD.least, HEAD.most)
    if (leaves) this.moved = 0
    this.set = true
    this.wait = flows ? 0 : this.turning + between(this.manner.hold, this.random() ** 1.6)
  }

  /** Puts the bones where they are by now, between the pose left and the pose taken. */
  pose() {
    const [head, rest] = [ease(this.moved / this.turning), ease(this.moved / BODY)]
    const flow = ease(this.moved / FLOW)
    for (const { bone, neck, from, now, to } of this.bones) {
      const along = this.manner.flows ? flow : neck ? head : rest
      now.turn.slerpQuaternions(from.turn, to.turn, along)
      now.at.lerpVectors(from.at, to.at, along)
      bone.quaternion.copy(now.turn)
      bone.position.copy(now.at)
    }
  }

  rattle(whole = this.random() < RATTLE.whole) {
    this.shake = { whole, seconds: 0, lasts: whole ? RATTLE.seconds : WAG }
  }

  /** Adds the shake to the pose the bones are in. */
  swing({ whole, seconds, lasts }) {
    const t = seconds / lasts
    const beat = seconds * BEAT * 2 * Math.PI
    for (const { bone, swing, parent, now } of this.bones) {
      if (!swing || !(whole || swing.wags)) continue
      const peak = whole ? swing.peak : 0.4
      // Up to its peak and down again, from nothing to nothing.
      const swell = Math.sin(Math.PI * (t < peak ? t / peak : 1 + (t - peak) / (1 - peak)) * 0.5) ** 2
      const degrees = swell * (swing.by * Math.sin(beat - swing.lag) + (swing.open ?? 0))
      turned.setFromAxisAngle(swing.axis, degrees * DEGREE)
      bone.quaternion.copy(now.turn).premultiply(within(parent, turned))
    }
  }

  /**
   * Moves the bird on by `seconds`; `toward()` is asked for a way to look, or undefined, when it next turns.
   * True while it moves too fast to be shown at a leisurely rate of frames.
   */
  step(seconds, toward) {
    this.unplayed += seconds
    this.wait -= seconds
    this.moved += seconds
    if (this.wait <= 0) this.take(toward?.())
    if (this.manner.shakes && !this.shake && (this.rest -= seconds) <= 0) {
      this.rattle()
      this.rest = between(EVERY, this.random())
    }
    const shaking = this.shake
    if (shaking && (shaking.seconds += seconds) >= shaking.lasts) this.shake = null
    // Held still, it costs nothing.
    if (this.manner.flows || this.moved - seconds < Math.max(BODY, this.turning) || shaking) this.pose()
    if (this.shake) this.swing(this.shake)
    return Boolean(this.shake || (!this.manner.flows && this.moved < this.turning))
  }
}
