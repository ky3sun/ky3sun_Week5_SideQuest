# 1. Project Title

**GBDA 302 – Week 5 Side Quest: Camera Follow + Physics + Sound Reactive FX**

---

# 2. Group Members

Kaiyang Sun  
WatID: ky3sun  
Student Number: 21026054

---

# 3. Description

This Week 5 sketch builds on a top-down camera-follow world and adds **simple physics** and **sound-reactive visual effects**. The player moves in world space with velocity, acceleration, friction, and basic collision response. When the player collides with obstacles or world bounds, the system triggers a combined multi-sensory response: a short sound effect plus visible feedback (particle burst and expanding shock ring).

A dash action adds a second reactive trigger: pressing SPACE applies a short speed burst and produces a “whoosh” sound + ring effect. The camera remains centered on the player using a view transform (`translate(-cam.x, -cam.y)`), while the HUD is drawn in screen space after the transform.

Player experience:

- Explore a large scrolling world while the camera follows the player
- Feel momentum through acceleration and friction
- Collisions produce immediate audiovisual feedback
- Dash provides a controlled burst of speed and a distinct effect

---

# 4. Setup and Interaction Instructions

## How to Run

1. Open the project folder in Visual Studio Code.
2. Start a local server (recommended: VS Code Live Server) and open `index.html`.
3. Make sure `p5.js` is linked correctly.

## Controls

- Move: **WASD** or **Arrow Keys**
- Dash: **SPACE**
- Enable sound: **M** (required by browsers before audio can play)

## What to Look For

- The camera stays centered on the player while the world scrolls.
- Colliding with obstacles triggers particles + shock ring + hit sound.
- Dashing triggers a ring + dash sound.

---

# 5. Iteration Notes

## a. Post-Playtest: Three Changes Made

1. **Reduced collision “bounciness”**
   - Early testing caused the player to jitter after collisions. Velocity damping was increased after impact to make collisions feel controlled and reduce repeated bouncing.

2. **Adjusted friction and max speed for readability**
   - The player accelerated too quickly and the camera movement felt hard to track. Friction and speed caps were tuned so motion still feels physical but remains playable.

3. **Made sound activation explicit**
   - Because browsers block autoplay audio, an on-screen instruction was added to press **M** to enable sound, avoiding confusion during testing.

## b. Post-Showcase: Two Planned Improvements

1. **Add a clearer dash cooldown indicator**
   - A small HUD bar or icon could communicate when dash is available again.

2. **Add variation in obstacle feedback**
   - Different obstacle types could trigger different sound pitches or particle behaviours to improve readability and variety.

---

# 6. Assets

No external images, sprites, audio files, or third-party assets were used.  
All visuals and sounds were generated procedurally in p5.js.

---

# 7. References

## a. In-text / In-program Citations (ACM Format)

[1] p5.js Contributors. 2026. _p5.js Reference_. Retrieved February 18, 2026 from https://p5js.org/reference/  
[2] Mozilla. 2026. _Web Audio Autoplay Policy (User Gesture Requirements)_. Retrieved February 18, 2026 from https://developer.mozilla.org/

## b. Additional Relevant Sources

## None.

# GenAI Use

GenAI (ChatGPT
