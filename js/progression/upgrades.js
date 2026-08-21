/**
 * AUGMENT & UPGRADE PROGRESSION SYSTEM
 * Offers rogue-lite cybernetic perks between combat waves.
 */
class UpgradeSystem {
  constructor() {
    this.allPerks = [
      {
        id: 'chain_lightning',
        name: 'TESLA CHAIN OVERLOAD',
        desc: 'Weapon impacts unleash high-voltage electrical arcs that leap to up to 4 nearby hostiles with +200% arc damage.',
        icon: '⚡',
        tier: 'LEGENDARY',
        apply: (player) => {
          player.perks.chainLightning = (player.perks.chainLightning || 0) + 2;
        }
      },
      {
        id: 'vampirism',
        name: 'NANITE SIPHON (LIFE LEECH)',
        desc: 'Hostile terminations and critical strikes instantly restore +15 HP and +25 Shield.',
        icon: '💉',
        tier: 'RARE',
        apply: (player) => {
          player.perks.vampire = (player.perks.vampire || 0) + 2;
        }
      },
      {
        id: 'drone_helper',
        name: 'AUTONOMOUS COMBAT DRONE',
        desc: 'Deploys an orbital micro-drone companion that targets and eliminates surrounding hostiles with rapid plasma lasers.',
        icon: '🛸',
        tier: 'EPIC',
        apply: (player) => {
          player.perks.hasDrone = true;
          player.perks.droneFireTimer = 0.25;
        }
      },
      {
        id: 'hyper_overclock',
        name: 'KINETIC OVERCLOCK',
        desc: 'Increases firing speed of all weapons by +50%, reduces reload duration by 50%, and boosts damage by +30%.',
        icon: '🔥',
        tier: 'RARE',
        apply: (player) => {
          player.perks.damageMultiplier *= 1.3;
          for (const w of player.weapons) {
            w.fireRate *= 1.5;
            w.fireInterval = 1 / w.fireRate;
            w.reloadTime *= 0.5;
          }
        }
      },
      {
        id: 'crit_catalyst',
        name: 'SYNAPTIC TARGETING',
        desc: 'Increases critical hit strike rate by +30% and boosts critical damage multiplier to 3.2x.',
        icon: '🎯',
        tier: 'RARE',
        apply: (player) => {
          player.perks.critChance += 0.30;
          player.perks.critDamage = 3.2;
        }
      },
      {
        id: 'dash_booster',
        name: 'WARP DASH CAPACITOR',
        desc: 'Reduces Dodge-Roll cooldown by 50%, boosts dash speed by +40%, and extends invulnerability frames.',
        icon: '💨',
        tier: 'UNCOMMON',
        apply: (player) => {
          player.perks.dashCooldownReduction = Math.min(0.7, player.perks.dashCooldownReduction + 0.4);
          player.dashDuration += 0.08;
          player.dashSpeed *= 1.3;
        }
      },
      {
        id: 'titan_chassis',
        name: 'NANO-TITANIUM PLATING',
        desc: 'Expands Maximum Health by +100 and Maximum Shield capacity by +100 with instant full restore.',
        icon: '🛡️',
        tier: 'COMMON',
        apply: (player) => {
          player.maxHp += 100;
          player.hp = player.maxHp;
          player.maxShield += 100;
          player.shield = player.maxShield;
        }
      },
      {
        id: 'speed_stim',
        name: 'ADRENALINE ACCELERATOR',
        desc: 'Permanent +40% sprint movement speed boost and instant shield recharge response.',
        icon: '🏃',
        tier: 'COMMON',
        apply: (player) => {
          player.perks.speedMultiplier += 0.40;
          player.shieldRegenDelay = 1.0;
          player.shieldRegenRate *= 2.0;
        }
      },
      // --- PHASE 3 ABILITY AUGMENTS ---
      {
        id: 'void_convergence',
        name: 'VOID CONVERGENCE',
        desc: 'Void Slash [Q] unleashes 5 piercing spatial crescent waves in a fan spread with +50 damage.',
        icon: '🌌',
        tier: 'LEGENDARY',
        apply: (player) => {
          player.perks.voidConvergence = true;
        }
      },
      {
        id: 'chronos_dominion',
        name: 'CHRONOS DOMINION',
        desc: 'Time Break [E] duration extended by +2.5s and instantly restores +50 HP and +30 Shield on cast.',
        icon: '⏳',
        tier: 'EPIC',
        apply: (player) => {
          player.perks.chronosDominion = true;
        }
      },
      {
        id: 'phantom_vortex',
        name: 'PHANTOM VORTEX',
        desc: 'Phantom Step [R] creates high-velocity blade vortices at both departure and arrival points (+140 damage).',
        icon: '🌀',
        tier: 'EPIC',
        apply: (player) => {
          player.perks.phantomVortex = true;
        }
      },
      {
        id: 'astral_resonance',
        name: 'ASTRAL RESONANCE',
        desc: 'Reduces all Ability cooldowns by 40%, reduces Energy costs by 30%, and boosts Energy regeneration by +60%.',
        icon: '✦',
        tier: 'LEGENDARY',
        apply: (player) => {
          player.perks.astralResonance = true;
          player.perks.abilityCooldownReduction = Math.min(0.6, player.perks.abilityCooldownReduction + 0.35);
        }
      }
    ];

    this.activePerks = [];
  }

  getRandomOptions(count = 3) {
    const shuffled = [...this.allPerks].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }

  applyPerk(perkId, player) {
    const perk = this.allPerks.find(p => p.id === perkId);
    if (!perk) return;

    perk.apply(player);
    this.activePerks.push(perk);

    if (window.soundEngine) {
      window.soundEngine.playLevelUp();
    }

    this.updatePerksHUD();
  }

  loadSavedPerks(perkIds, player) {
    this.activePerks = [];
    if (!Array.isArray(perkIds)) return;
    for (const id of perkIds) {
      const perk = this.allPerks.find(p => p.id === id);
      if (perk) {
        perk.apply(player);
        this.activePerks.push(perk);
      }
    }
    this.updatePerksHUD();
  }

  getActivePerkIds() {
    return this.activePerks.map(p => p.id);
  }

  updatePerksHUD() {
    const listEl = document.getElementById('perks-list');
    if (!listEl) return;

    listEl.innerHTML = '';
    for (const perk of this.activePerks) {
      const badge = document.createElement('div');
      badge.className = 'perk-badge';
      badge.innerHTML = `<span>${perk.icon}</span><span>${perk.name}</span>`;
      listEl.appendChild(badge);
    }
  }
}

window.UpgradeSystem = UpgradeSystem;
