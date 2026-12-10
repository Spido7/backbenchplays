export class CricketEngine {
  constructor(variant = "hand", maxWickets = 1) {
    this.reset(variant, maxWickets);
  }

  reset(variant = this.variant || "hand", maxWickets = this.maxWickets || 1) {
    this.variant = variant; // "hand" | "book"
    this.maxWickets = maxWickets;
    this.phase = "TOSS"; // "TOSS" | "PLAYING" | "GAMEOVER"
    this.innings = 1;
    this.batter = 0; // 0 = P1, 1 = P2
    this.target = null;
    this.winner = null; // 0, 1, or "TIE"

    this.players = [
      { id: 0, name: "Player 1", score: 0, wickets: 0, move: null },
      { id: 1, name: "Player 2", score: 0, wickets: 0, move: null }
    ];

    this.lastEvent = {
      text: "Toss: Player 1 chooses Bat or Bowl!",
      p0Move: null,
      p1Move: null,
      pageNumber: null,
      isOut: false,
      runsScored: 0
    };
  }

  chooseToss(playerIndex, choice) {
    if (this.phase !== "TOSS" || playerIndex !== 0) return false;
    if (choice !== "BAT" && choice !== "BOWL") return false;

    this.batter = choice === "BAT" ? 0 : 1;
    this.phase = "PLAYING";
    this.lastEvent = {
      text: `${this.players[this.batter].name} is batting first!`,
      p0Move: null,
      p1Move: null,
      pageNumber: null,
      isOut: false,
      runsScored: 0
    };
    return true;
  }

  submitMove(playerIndex, value) {
    if (this.phase !== "PLAYING") return { updated: false };

    // --- BOOK CRICKET (Only current batter flips the page) ---
    if (this.variant === "book") {
      if (playerIndex !== this.batter) return { updated: false };
      this._resolveBookFlip();
      return { updated: true };
    }

    // --- HAND CRICKET (Both players pick 1–6 simultaneously) ---
    const num = Number(value);
    if (!Number.isInteger(num) || num < 1 || num > 6) return { updated: false };

    this.players[playerIndex].move = num;
    if (this.players[0].move !== null && this.players[1].move !== null) {
      this._resolveHandBall();
    }
    return { updated: true };
  }

  _resolveHandBall() {
    const m0 = this.players[0].move;
    const m1 = this.players[1].move;
    const batPlayer = this.players[this.batter];
    const batMove = this.batter === 0 ? m0 : m1;
    const bowlMove = this.batter === 0 ? m1 : m0;

    let isOut = false;
    let runsScored = 0;
    let text = "";

    if (batMove === bowlMove) {
      isOut = true;
      batPlayer.wickets += 1;
      text = `OUT! Both threw ${batMove}!`;
    } else {
      runsScored = batMove;
      batPlayer.score += runsScored;
      text = `${batPlayer.name} smashed ${runsScored} run${runsScored > 1 ? "s" : ""}! (Bowl: ${bowlMove})`;
    }

    this.players[0].move = null;
    this.players[1].move = null;

    this.lastEvent = { text, p0Move: m0, p1Move: m1, pageNumber: null, isOut, runsScored };
    this._checkInningsOrWin();
  }

  _resolveBookFlip() {
    // Classic Indian Book Cricket: right-hand pages are even (2 to 300)
    const pageNumber = (Math.floor(Math.random() * 150) + 1) * 2;
    const lastDigit = pageNumber % 10;
    const batPlayer = this.players[this.batter];

    let isOut = false;
    let runsScored = 0;
    let text = "";

    if (lastDigit === 0) {
      isOut = true;
      batPlayer.wickets += 1;
      text = `Page ${pageNumber} (ends in 0) — OUT!`;
    } else if (lastDigit === 8) {
      runsScored = 0;
      text = `Page ${pageNumber} (ends in 8) — Dot ball (0 runs).`;
    } else {
      runsScored = lastDigit; // 2, 4, or 6
      batPlayer.score += runsScored;
      text = `Page ${pageNumber} — ${runsScored} runs!`;
    }

    this.lastEvent = {
      text,
      p0Move: null,
      p1Move: null,
      pageNumber,
      isOut,
      runsScored
    };
    this._checkInningsOrWin();
  }

  _checkInningsOrWin() {
    const batPlayer = this.players[this.batter];
    const bowlIndex = 1 - this.batter;

    // Check immediate chase victory in Innings 2
    if (this.innings === 2 && batPlayer.score >= this.target) {
      this.phase = "GAMEOVER";
      this.winner = this.batter;
      this.lastEvent.text += ` ${batPlayer.name} wins the chase!`;
      return;
    }

    // Check if all out
    if (batPlayer.wickets >= this.maxWickets) {
      if (this.innings === 1) {
        this.target = batPlayer.score + 1;
        this.innings = 2;
        this.batter = bowlIndex;
        this.lastEvent.text += ` Innings break! ${this.players[this.batter].name} needs ${this.target} to win.`;
      } else {
        this.phase = "GAMEOVER";
        if (batPlayer.score === this.target - 1) {
          this.winner = "TIE";
          this.lastEvent.text += " Match TIED!";
        } else {
          this.winner = bowlIndex;
          this.lastEvent.text += ` ${this.players[bowlIndex].name} defends the target and wins!`;
        }
      }
    }
  }

  getPublicState() {
    return {
      variant: this.variant,
      maxWickets: this.maxWickets,
      phase: this.phase,
      innings: this.innings,
      batter: this.batter,
      target: this.target,
      winner: this.winner,
      lastEvent: this.lastEvent,
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        score: p.score,
        wickets: p.wickets,
        ready: p.move !== null
      }))
    };
  }
}

