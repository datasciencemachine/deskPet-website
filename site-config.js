/*
 * DeskPet website configuration
 *
 * Installers are distributed via GitHub Releases (not hosted on Cloudflare Pages):
 * - macOS:   https://github.com/datasciencemachine/deskPet-website/releases/latest/download/DeskPet.dmg
 * - Windows: https://github.com/datasciencemachine/deskPet-website/releases/latest/download/DeskPet-Setup.exe
 *
 * Publishing a new GitHub Release with the same asset filenames automatically
 * updates the live download links without requiring website code changes.
 * Update `version` below only if you want to change the displayed version label.
 */
window.DESKPET_CONFIG = {
  version: "0.1.0",
  builds: {
    mac: {
      available: true,
      url: "https://github.com/datasciencemachine/deskPet-website/releases/download/macOS/DeskPet.dmg",
      label: "macOS 14+ · Apple Silicon & Intel"
    },
    win: {
      available: true,
      url: "https://github.com/datasciencemachine/deskPet-website/releases/download/untagged-a3ccf4e49fe9f9f4875a/shareable.zip",
      label: "Windows 10 / 11 (64-bit)"
    }
  },
  feedbackUrl: "",
  integrations: {
    chrome: { available: false, url: "" },
    vscode: { available: false, url: "" }
  },
  avoidanceDemo: {
    idleSrc: "assets/webp/reactions/blinking.webp",
    scootSrc: "assets/webp/actions/avoid.webp",
    scootDurationMs: 1880,
    scootFallbackSrc: "assets/webp/reactions/headTilt.webp",
    settledSrc: "assets/webp/reactions/loafTuck.webp"
  },
  showcaseCrossfadeMs: 380,
  /*
   * Companion showcase sequence.
   * Add, remove, or reorder moments by editing this array.
   * - src: path to an existing transparent WebP or GIF animation
   * - alt: accessible description of the animation
   * - caption: optional short caption shown beneath the animation (omit or "" to hide)
   * - duration: how long (in ms) the animation plays before crossfading to the next
   */
  showcaseSequence: [
    {
      src: "assets/webp/reactions/coding.webp",
      alt: "DeskPet cat typing along on a tiny keyboard",
      caption: "Typing along while you’re heads down in code.",
      duration: 5020
    },
    {
      src: "assets/webp/reactions/mailCheck.webp",
      alt: "DeskPet cat checking a stack of mail",
      caption: "Sorting through the inbox right beside you.",
      duration: 5200
    },
    {
      src: "assets/webp/reactions/stretchForward.webp",
      alt: "DeskPet cat doing a big stretch",
      caption: "Pausing for a well-earned afternoon stretch.",
      duration: 4400
    },
    {
      src: "assets/webp/reactions/blinking.webp",
      alt: "DeskPet cat sitting quietly and blinking",
      caption: "Keeping you quiet company between tasks.",
      duration: 5900
    },
    {
      src: "assets/webp/reactions/playinYarn.webp",
      alt: "DeskPet cat batting at a pink ball of yarn",
      caption: "Batting a ball of yarn between tasks.",
      duration: 3120
    },
    {
      src: "assets/webp/reactions/goingToSleep.webp",
      alt: "DeskPet cat getting sleepy and curling up",
      caption: "Getting sleepy as the workday winds down.",
      duration: 2300
    },
    {
      src: "assets/webp/reactions/sleeping.webp",
      alt: "DeskPet cat curled up sleeping peacefully",
      caption: "Curled up fast asleep for the night.",
      duration: 5450
    },
    {
      src: "assets/webp/reactions/wakingUp.webp",
      alt: "DeskPet cat waking up refreshed",
      caption: "Waking up ready to do it all over again.",
      duration: 2300
    }
  ]
};
