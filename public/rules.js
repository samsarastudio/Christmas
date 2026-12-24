const instructions = [
  [
    "Check your phone in secret. One player is the Police, one is the Kallan and everyone else is a Naattukaaran.",
    "Answer the case question on the TV and compare stories. The Kallan can bluff. The Police get one chance to tap a suspect on their phone.",
    "A correct pick earns the Police 2 points. A wrong pick or a 45-second timeout gives the Kallan 2 points.",
  ],
  [
    "The actor sees a film title on their phone. Everyone else guesses out loud.",
    "Use gestures and expressions only. No talking, spelling or showing the screen. You have 90 seconds.",
    "The actor taps the first correct guesser. Both earn 1 point. Time runs out without a winner if nobody gets it. The next player acts next round.",
  ],
  [
    "Read the sound or situation on the TV. Buzz on your phone when you know a song. The first buzz gets the floor.",
    "Sing two lines beginning with that sound or fitting the situation. In auto play, you have 25 seconds to buzz and 40 seconds to sing.",
    "The host accepts a good song for 2 points. A miss locks that singer out and lets the others buzz again.",
  ],
  [
    "Read your private word. One person has a different but related word. Nobody knows for sure which word is the odd one out.",
    "Take turns giving one clue aloud each. Keep the word itself secret. After three passes, vote for someone else on your phone within 25 seconds.",
    "If the imposter alone gets the most votes, each correct voter earns 2 points. Otherwise the imposter gets 2 points, including on a tie.",
  ],
  [
    "Read the question on the TV or your phone. There are four possible answers.",
    "Tap one answer on your phone within 25 seconds. Your first choice is final. The round closes early if everyone answers.",
    "The fastest correct player earns 2 points. Every other correct answer earns 1. Wrong or missed answers earn zero.",
  ],
  [
    "Read the prompt and decide who fits it best. Keep your choice private until everyone has voted.",
    "Tap another player on your phone within 20 seconds. You get one vote and cannot vote for yourself.",
    "The sole top pick gets 15 seconds to explain and earns 1 point. A tie ends the round with no points.",
  ],
  [
    "Read your private prompt and draw it on your phone. Avoid letters and numbers. Submit before your sketch passes to the next player.",
    "Guess the picture you receive in a few words. Groups of five or more draw and guess a second time. Auto play gives 60 seconds to draw and 30 to guess.",
    "Watch each chain unfold on the TV and compare the final guess with the first prompt. This round has no points.",
  ],
  [
    "Start with five cards. On your turn, tap a card matching the top card’s colour or number. Drawing one card ends your turn.",
    "With two cards left, check ONNU! before playing your next card. Forget and you draw a penalty card.",
    "Empty your hand first for 5 points. Finish on the bonus colour or either bonus number for 2 more. In auto play a missed 20-second turn draws a card. If everyone skips in succession the round ends.",
  ],
  [
    "Check the letter on the TV. Enter a word starting with that letter for each of the four categories shown. Categories change every round. Use English letters.",
    "Submit all four fields together within 60 seconds. Leave blanks if stuck. The host can reject invalid entries during review.",
    "Each unique valid answer earns 2 points. Matching answers in the same category earn 1 each. Blank or rejected entries score zero.",
  ],
  [
    "Your phone holds a shuffled 5 by 5 board with numbers from 1 to 25. Every board has its own order.",
    "Watch the TV for each call. Matching squares light up automatically. In auto play a new number appears every 4 seconds.",
    "Complete five whole rows, columns or diagonals in any combination. Winners earn 5 points. Anyone completing all three highlighted lines by the end gets 2 extra points.",
  ],
  [
    "Check your secret role. At night the Mafia chooses a victim and the Healer protects one person, including themselves. With seven or more players a Detective investigates one suspect.",
    "By day, answer the story question, compare alibis and vote on another active player. The sole top pick is out. A tie spares everyone. Eliminated players stay silent.",
    "The village wins by voting out the Mafia. The Mafia wins by surviving to the final two. Each winning team member earns 2 points.",
  ],
  [
    "Turn up the TV and listen to a 10-second Malayalam film tune. Keep guesses quiet so everyone can play.",
    "Once the audio begins, choose one of four song titles on your phone within 25 seconds. Your first answer is final.",
    "The fastest correct guess earns 2 points and other correct guesses earn 1. The host can replay the clip without resetting the clock or skip to a different song.",
  ],
];
function rulesPage(s) {
  const [title, min, , , max] = games[s.game];
  return (
    '<section class="panel guide"><h2>How to play</h2><div class="tag">' +
    (s.scenarioCount ? s.scenarioCount + " scenarios · " : "") +
    min +
    "–" +
    max +
    " players · " +
    (s.auto ? "Auto play · 5 rounds" : "Host advances rounds") +
    '</div><ol class="ruleSteps">' +
    instructions[s.game]
      .map(
        (line, i) =>
          "<li><strong>" +
          ["Get ready", "Your turn", "How it ends"][i] +
          "</strong>" +
          esc(line) +
          "</li>",
      )
      .join("") +
    "</ol>" +
    (s.controlling
      ? go("Start game", "begin") + btn("Back to lobby", "lobby")
      : hint("The host will start when everyone is ready.")) +
    "</section>"
  );
}
