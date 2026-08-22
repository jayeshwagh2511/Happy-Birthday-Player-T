/**
 * INPUT MANAGER
 * Handles smooth keyboard and mouse tracking with world coordinate translation.
 */
class InputManager {
  constructor() {
    this.keys = {};
    this.keysPressed = {};
    this.mouse = {
      x: window.innerWidth ? window.innerWidth / 2 : 0,
      y: window.innerHeight ? window.innerHeight / 2 : 0,
      worldX: 0,
      worldY: 0,
      left: false,
      right: false,
      leftPressed: false,
      rightPressed: false,
      wheelDelta: 0
    };
    this.virtualMove = { x: 0, y: 0 };
    this.crosshairEl = null;
    this.joystickTouchId = null;
    this.joystickCenter = { x: 0, y: 0 };
    this.isTouchDevice = false;

    this.initListeners();
    this.initTouchControls();
  }

  initListeners() {
    window.addEventListener('DOMContentLoaded', () => {
      this.crosshairEl = document.getElementById('crosshair');
    });

    window.addEventListener('keydown', (e) => {
      if (!this.keys[e.code]) {
        this.keysPressed[e.code] = true;
      }
      this.keys[e.code] = true;

      // Prevent default page scroll on Space, Arrow keys
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      this.keysPressed[e.code] = false;
    });

    window.addEventListener('mousemove', (e) => {
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;

      if (this.crosshairEl) {
        this.crosshairEl.style.left = `${e.clientX}px`;
        this.crosshairEl.style.top = `${e.clientY}px`;
      }
    });

    window.addEventListener('mousedown', (e) => {
      // Resume audio on first user gesture
      if (window.soundEngine) {
        window.soundEngine.init();
        window.soundEngine.resume();
      }

      if (e.button === 0) {
        if (!this.mouse.left) this.mouse.leftPressed = true;
        this.mouse.left = true;
      } else if (e.button === 2) {
        if (!this.mouse.right) this.mouse.rightPressed = true;
        this.mouse.right = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.mouse.left = false;
      if (e.button === 2) this.mouse.right = false;
    });

    window.addEventListener('wheel', (e) => {
      this.mouse.wheelDelta = Math.sign(e.deltaY);
    }, { passive: true });

    // Disable default browser context menu on right click
    window.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }

  initTouchControls() {
    const checkTouch = () => {
      this.isTouchDevice = true;
      if (document.body) document.body.classList.add('has-touch');
      const mobileControls = document.getElementById('mobile-touch-controls');
      if (mobileControls && window.game && window.game.state === 'GAMEPLAY') {
        mobileControls.classList.remove('mobile-hidden');
      }
    };

    window.addEventListener('touchstart', checkTouch, { passive: true, once: true });
    if (('ontouchstart' in window) || (navigator && navigator.maxTouchPoints > 0)) {
      checkTouch();
    }

    const bindTouchDOMElements = () => {
      const joystickZone = document.getElementById('mobile-joystick-zone');
      const joystickBase = document.getElementById('mobile-joystick-base');
      const joystickThumb = document.getElementById('mobile-joystick-thumb');

      if (joystickZone && joystickThumb) {
        const updateJoystick = (touch) => {
          const rect = joystickBase.getBoundingClientRect();
          const centerX = rect.left + rect.width / 2;
          const centerY = rect.top + rect.height / 2;
          const dx = touch.clientX - centerX;
          const dy = touch.clientY - centerY;
          const dist = Math.hypot(dx, dy);
          const maxRadius = 45;

          const clampedDist = Math.min(dist, maxRadius);
          const angle = Math.atan2(dy, dx);
          const thumbX = Math.cos(angle) * clampedDist;
          const thumbY = Math.sin(angle) * clampedDist;

          joystickThumb.style.transform = `translate(${thumbX}px, ${thumbY}px)`;

          // Normalize vector -1 to 1
          const norm = clampedDist / maxRadius;
          if (norm > 0.12) {
            this.virtualMove.x = Math.cos(angle) * norm;
            this.virtualMove.y = Math.sin(angle) * norm;

            // Auto-aim towards movement direction on mobile if not manually aiming
            if (this.isTouchDevice && !this.manualTouchAim) {
              this.mouse.x = window.innerWidth / 2 + this.virtualMove.x * 200;
              this.mouse.y = window.innerHeight / 2 + this.virtualMove.y * 200;
            }
          } else {
            this.virtualMove.x = 0;
            this.virtualMove.y = 0;
          }
        };

        const resetJoystick = () => {
          this.joystickTouchId = null;
          this.virtualMove.x = 0;
          this.virtualMove.y = 0;
          joystickThumb.style.transform = 'translate(0px, 0px)';
        };

        joystickZone.addEventListener('touchstart', (e) => {
          e.preventDefault();
          if (this.joystickTouchId === null && e.changedTouches.length > 0) {
            const touch = e.changedTouches[0];
            this.joystickTouchId = touch.identifier;
            updateJoystick(touch);
          }
        }, { passive: false });

        window.addEventListener('touchmove', (e) => {
          if (this.joystickTouchId !== null) {
            for (let i = 0; i < e.touches.length; i++) {
              if (e.touches[i].identifier === this.joystickTouchId) {
                updateJoystick(e.touches[i]);
                break;
              }
            }
          }
        }, { passive: true });

        const endTouch = (e) => {
          if (this.joystickTouchId !== null) {
            for (let i = 0; i < e.changedTouches.length; i++) {
              if (e.changedTouches[i].identifier === this.joystickTouchId) {
                resetJoystick();
                break;
              }
            }
          }
        };

        window.addEventListener('touchend', endTouch, { passive: true });
        window.addEventListener('touchcancel', endTouch, { passive: true });
      }

      // Touch Buttons Setup
      const bindTouchKey = (id, keyCode) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.addEventListener('touchstart', (e) => {
          e.preventDefault();
          this.pressKey(keyCode);
        }, { passive: false });
        btn.addEventListener('touchend', (e) => {
          e.preventDefault();
          this.releaseKey(keyCode);
        }, { passive: false });
      };

      bindTouchKey('btn-touch-dash', 'Space');
      bindTouchKey('btn-touch-q', 'KeyQ');
      bindTouchKey('btn-touch-e', 'KeyE');
      bindTouchKey('btn-touch-r', 'KeyR');
      bindTouchKey('btn-touch-c', 'KeyC');

      // Touch Attack (Left Click)
      const btnAttack = document.getElementById('btn-touch-attack');
      if (btnAttack) {
        btnAttack.addEventListener('touchstart', (e) => {
          e.preventDefault();
          this.pressMouse(0);
        }, { passive: false });
        btnAttack.addEventListener('touchend', (e) => {
          e.preventDefault();
          this.releaseMouse(0);
        }, { passive: false });
      }

      // Touch Deflect (Right Click)
      const btnDeflect = document.getElementById('btn-touch-deflect');
      if (btnDeflect) {
        btnDeflect.addEventListener('touchstart', (e) => {
          e.preventDefault();
          this.pressMouse(2);
        }, { passive: false });
        btnDeflect.addEventListener('touchend', (e) => {
          e.preventDefault();
          this.releaseMouse(2);
        }, { passive: false });
      }

      // Touch Pause & Weapon Switch Buttons
      const btnTouchPause = document.getElementById('btn-touch-pause');
      if (btnTouchPause) {
        btnTouchPause.addEventListener('click', (e) => {
          e.preventDefault();
          if (window.cyberStrikeFighterGame) {
            window.cyberStrikeFighterGame.togglePause();
          }
        });
      }

      const btnTouchWeapon = document.getElementById('btn-touch-weapon');
      if (btnTouchWeapon) {
        btnTouchWeapon.addEventListener('click', (e) => {
          e.preventDefault();
          if (window.cyberStrikeFighterGame && window.cyberStrikeFighterGame.player) {
            const p = window.cyberStrikeFighterGame.player;
            const nextIdx = (p.selectedWeaponIndex + 1) % p.weapons.length;
            p.selectWeapon(nextIdx);
          }
        });
      }

      // Touch Aim Drag on Right Side of Canvas
      const gameCanvas = document.getElementById('gameCanvas');
      if (gameCanvas) {
        gameCanvas.addEventListener('touchmove', (e) => {
          for (let i = 0; i < e.touches.length; i++) {
            const touch = e.touches[i];
            if (touch.identifier !== this.joystickTouchId && touch.clientX > window.innerWidth * 0.35) {
              this.manualTouchAim = true;
              this.mouse.x = touch.clientX;
              this.mouse.y = touch.clientY;
            }
          }
        }, { passive: true });
      }
    };

    window.addEventListener('DOMContentLoaded', bindTouchDOMElements);
    if (document.readyState === 'complete' || document.readyState === 'interactive' || (typeof document.getElementById === 'function' && document.getElementById('mobile-joystick-zone'))) {
      bindTouchDOMElements();
    }
  }

  pressKey(code) {
    if (!this.keys[code]) {
      this.keysPressed[code] = true;
    }
    this.keys[code] = true;
  }

  releaseKey(code) {
    this.keys[code] = false;
    this.keysPressed[code] = false;
  }

  pressMouse(btn = 0) {
    if (btn === 0) {
      if (!this.mouse.left) this.mouse.leftPressed = true;
      this.mouse.left = true;
    } else if (btn === 2) {
      if (!this.mouse.right) this.mouse.rightPressed = true;
      this.mouse.right = true;
    }
  }

  releaseMouse(btn = 0) {
    if (btn === 0) this.mouse.left = false;
    if (btn === 2) this.mouse.right = false;
  }

  updateWorldCoordinates(camera) {
    if (!camera) return;
    this.mouse.worldX = (this.mouse.x - camera.viewportWidth / 2) / camera.zoom + camera.x;
    this.mouse.worldY = (this.mouse.y - camera.viewportHeight / 2) / camera.zoom + camera.y;
  }

  isKeyDown(code) {
    if (code === 'KeyW' || code === 'ArrowUp') return !!this.keys[code] || this.virtualMove.y < -0.25;
    if (code === 'KeyS' || code === 'ArrowDown') return !!this.keys[code] || this.virtualMove.y > 0.25;
    if (code === 'KeyA' || code === 'ArrowLeft') return !!this.keys[code] || this.virtualMove.x < -0.25;
    if (code === 'KeyD' || code === 'ArrowRight') return !!this.keys[code] || this.virtualMove.x > 0.25;
    return !!this.keys[code];
  }

  consumeKeyPress(code) {
    if (this.keysPressed[code]) {
      this.keysPressed[code] = false;
      return true;
    }
    return false;
  }

  isMouseDown(btn = 0) {
    return btn === 0 ? this.mouse.left : this.mouse.right;
  }

  consumeMouseClick(btn = 0) {
    if (btn === 0 && this.mouse.leftPressed) {
      this.mouse.leftPressed = false;
      return true;
    }
    if (btn === 2 && this.mouse.rightPressed) {
      this.mouse.rightPressed = false;
      return true;
    }
    return false;
  }

  consumeWheelDelta() {
    const delta = this.mouse.wheelDelta;
    this.mouse.wheelDelta = 0;
    return delta;
  }

  // Clear single-frame flags
  endFrame() {
    this.mouse.leftPressed = false;
    this.mouse.rightPressed = false;
    this.mouse.wheelDelta = 0;
    for (const key in this.keysPressed) {
      this.keysPressed[key] = false;
    }
  }
}

window.InputManager = InputManager;
window.inputManager = new InputManager();
