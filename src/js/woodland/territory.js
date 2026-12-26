// What the geese on the bank do about a visitor: stare, then threaten with the neck low,
// and a bold one that is not heeded runs at them, stops short and walks home. Only
// where a bird is and what it is about; fauna.js draws it. No three.js: tests/territory.test.mjs.
import { heightAt } from '../grove/relief.js'
import { WATER } from '../grove/shore.js'
import { treesNear } from './stand.js'

// Metres to the visitor at which a bird begins each, and at which it leaves off: apart, so
// that someone standing on the line does not set it switching to and fro.
export const RANGE = { stare: { from: 5, until: 6.5 }, threat: { from: 3.5, until: 4.2 } }
export const LEASH = 4 // metres from home: reeds.js keeps 4.5 m clear round each bird
export const SHORT = 1.1 // metres from the visitor at which a charge stops
export const APART = 0.9 // metres between one bird and the next
const PATIENCE = 1.2 // seconds a bold bird threatens before it charges
const STAND = 3 // seconds it stands its ground at the end of the run
const REST = 15 // seconds until it charges again
const GIVE_UP = 12 // seconds after which nothing keeps it from walking home
// Metres a second the pack's two gaits cover at their own rate (woodland-fauna.mjs prints
// them): the feet slide if the loop is not played in step with the ground.
const GAITS = { Goose_Fast_Walk_Forward: 1.34, Goose_Run_Forward_01: 2.11 }
const [WALK, RUN] = Object.keys(GAITS)
const SPEED = { charge: 2.4, return: 1 }
const HASTE = 6 // metres a second gained each second
const SPIN = { charge: 5, return: 3, threat: 3.5 } // radians a second
const SHUFFLE = 0.6 // how fast it treads while it turns on the spot
const ASIDE = [0, 0.5, -0.5, 1, -1, 1.5, -1.5] // radians off the way home round what is in it

const wrapped = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

/** Whether a goose can walk at (x, z): dry, and no tree. */
function open(x, z) {
  if (heightAt(x, z) < WATER + 0.02) return false
  let trunks = 0
  treesNear(x, z, 0.6, () => trunks++)
  return !trunks
}

export class Guard {
  /** `place` is the bird's in habitat.js; `flock()` gives where every bird is now. */
  constructor(place, flock) {
    this.home = { x: place.x, z: place.z, turn: place.turn }
    Object.assign(this, this.home)
    this.bold = Boolean(place.bold)
    this.flock = flock
    this.enter('calm')
    this.tired = 0
  }

  enter(stage) {
    this.stage = stage
    this.since = 0
    this.speed = 0
    this.gait = null
  }

  /** Whether it is out of its place, or on its way. */
  get astray() {
    return this.stage === 'charge' || this.stage === 'stand' || this.stage === 'return' || this.gait !== null
  }

  get threatening() {
    return this.stage === 'threat' || this.stage === 'charge' || this.stage === 'stand'
  }

  /** Turns toward `way`; the angle still left. */
  face(way, seconds, spin) {
    const left = wrapped(way - this.turn)
    const by = Math.min(Math.abs(left), spin * seconds) * Math.sign(left)
    this.turn += by
    return Math.abs(left - by)
  }

  /** Turns on the spot, treading; true once it faces `way`. */
  tread(way, seconds) {
    const left = this.face(way, seconds, SPIN.threat)
    // A small correction is made without lifting the feet, and does not start them.
    this.gait = left > (this.gait ? 0.02 : 0.35) ? { clip: WALK, rate: SHUFFLE } : null
    return left < 1e-6
  }

  /** Goes `seconds` along the way it faces; false if something is in the way. */
  go(seconds, stage, within = Infinity, forced = false) {
    this.speed = Math.min(SPEED[stage], this.speed + HASTE * seconds)
    const length = Math.min(within, this.speed * seconds)
    const next = { x: this.x + length * Math.sin(this.turn), z: this.z + length * Math.cos(this.turn) }
    const crowded = this.flock().some((bird) => bird !== this && apart(bird, next) < APART && apart(bird, next) < apart(bird, this))
    if (!forced && (crowded || apart(next, this.home) > LEASH || !open(next.x, next.z))) return false
    this.x = next.x
    this.z = next.z
    const clip = stage === 'charge' ? RUN : WALK
    this.gait = { clip, rate: this.speed / GAITS[clip] }
    return true
  }

  /** Moves the bird on by `seconds`, with the visitor at `eye`. */
  step(seconds, eye) {
    const away = apart(eye, this)
    const toward = Math.atan2(eye.x - this.x, eye.z - this.z)
    this.since += seconds
    this.tired -= seconds
    this[this.stage](seconds, away, toward)
  }

  calm(seconds, away) {
    if (away < RANGE.stare.from) this.enter('stare')
  }

  stare(seconds, away) {
    if (away > RANGE.stare.until) this.enter('calm')
    else if (away < RANGE.threat.from) this.enter('threat')
  }

  threat(seconds, away, toward) {
    this.tread(toward, seconds)
    if (away > RANGE.threat.until) return this.enter('return')
    if (!this.bold || this.tired > 0 || this.since < PATIENCE || away > RANGE.threat.from || away < SHORT) return
    if (this.flock().some((bird) => bird !== this && ['charge', 'stand', 'return'].includes(bird.stage) && bird.bold)) return
    this.enter('charge')
  }

  charge(seconds, away, toward) {
    this.tired = REST
    this.face(toward, seconds, SPIN.charge)
    // A hair's breadth of rounding must not keep it running on the spot.
    if (away <= SHORT + 0.01 || !this.go(seconds, 'charge', away - SHORT)) this.enter('stand')
  }

  stand(seconds, away, toward) {
    this.tread(toward, seconds)
    if (this.since > STAND || away > RANGE.stare.from) this.enter('return')
  }

  return(seconds) {
    const left = apart(this, this.home)
    if (left < 1e-6) {
      Object.assign(this, { x: this.home.x, z: this.home.z })
      if (!this.tread(this.home.turn, seconds)) return
      this.turn = this.home.turn
      return this.enter('calm')
    }
    const way = Math.atan2(this.home.x - this.x, this.home.z - this.z)
    const forced = this.since > GIVE_UP
    // Round first, treading, then off.
    if (this.speed === 0 && this.face(way, seconds, SPIN.return) > 0.3) {
      this.gait = { clip: WALK, rate: SHUFFLE }
      return
    }
    const facing = this.turn
    for (const aside of ASIDE) {
      this.turn = facing
      this.face(way + aside, seconds, aside ? Infinity : SPIN.return)
      if (this.go(seconds, 'return', left, forced)) return
    }
    this.gait = null
  }
}
