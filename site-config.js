/*
 * DeskPet website configuration
 *
 * When installers are ready:
 * 1. Copy them into the /downloads folder.
 * 2. Set available: true for the matching platform below.
 * 3. Update the version and minimum OS requirements if needed.
 */
window.DESKPET_CONFIG = {
  version: "0.1.0",
  builds: {
    mac: {
      available: false,
      url: "downloads/DeskPet-mac.dmg",
      label: "macOS 14+ · Apple Silicon & Intel"
    },
    win: {
      available: false,
      url: "downloads/DeskPet-windows.exe",
      label: "Windows 10 / 11"
    }
  },
  feedbackUrl: "",
  integrations: {
    chrome: { available: false, url: "" },
    vscode: { available: false, url: "" }
  },
  showcaseCrossfadeMs: 380,
  /*
   * Companion showcase sequence.
   * Add, remove, or reorder moments by editing this array.
   * - src: path to an existing transparent GIF
   * - alt: accessible description of the animation
   * - caption: optional short caption shown beneath the animation (omit or "" to hide)
   * - duration: how long (in ms) the animation plays before crossfading to the next
   */
  showcaseSequence: [
    {
      src: "assets/gifs/reactions/blinkingMov.gif",
      alt: "DeskPet cat sitting quietly and blinking",
      caption: "Keeping you quiet company while the day begins.",
      duration: 4800
    },
    {
      src: "assets/gifs/reactions/coding.gif",
      alt: "DeskPet cat typing along on a tiny keyboard",
      caption: "Typing along while you’re heads down in code.",
      duration: 5400
    },
    {
      src: "assets/gifs/reactions/mailCheck.gif",
      alt: "DeskPet cat checking a stack of mail",
      caption: "Sorting through the inbox right beside you.",
      duration: 6000
    },
    {
      src: "assets/gifs/reactions/stretchForward.gif",
      alt: "DeskPet cat doing a big stretch",
      caption: "Pausing for a well-earned afternoon stretch.",
      duration: 3940
    },
    {
      src: "assets/gifs/reactions/playinYarn.gif",
      alt: "DeskPet cat batting at a pink ball of yarn",
      caption: "Batting a ball of yarn between tasks.",
      duration: 5040
    },
    {
      src: "assets/gifs/reactions/goingToSleep.gif",
      alt: "DeskPet cat getting sleepy and curling up",
      caption: "Getting sleepy as the workday winds down.",
      duration: 2300
    },
    {
      src: "assets/gifs/reactions/sleeping.gif",
      alt: "DeskPet cat curled up sleeping peacefully",
      caption: "Curled up fast asleep for the night.",
      duration: 5450
    },
    {
      src: "assets/gifs/reactions/wakingUp.gif",
      alt: "DeskPet cat waking up refreshed",
      caption: "Waking up ready to do it all over again.",
      duration: 2300
    }
  ]
};
