class BktEngine {
  constructor() {
    this.pKnown = 0.1;
    this.pGuess = 0.2;
    this.pSlip = 0.1;
    this.pLearn = 0.15;
    
    this.engagementState = 'ENGAGED';
    this.concept = 'Multiplication Groups';
  }

  updateAnswer(isCorrect) {
    let pKnownGivenObs;
    if (isCorrect) {
      const top = this.pKnown * (1 - this.pSlip);
      const bottom = top + (1 - this.pKnown) * this.pGuess;
      pKnownGivenObs = top / bottom;
    } else {
      const top = this.pKnown * this.pSlip;
      const bottom = top + (1 - this.pKnown) * (1 - this.pGuess);
      pKnownGivenObs = top / bottom;
    }

    let currentLearnRate = this.pLearn;
    switch (this.engagementState) {
      case 'DRIFTING': currentLearnRate *= 0.8; break;
      case 'CONFUSED': currentLearnRate *= 0.5; break;
      case 'LOST': currentLearnRate *= 0.2; break;
      default: break;
    }

    this.pKnown = pKnownGivenObs + (1 - pKnownGivenObs) * currentLearnRate;
    return this.pKnown;
  }

  updateEngagement(state) {
    this.engagementState = state;
    if (state === 'LOST') {
      this.pKnown = Math.max(0.1, this.pKnown - 0.05);
    }
  }

  getState() {
    return {
      mastery: this.pKnown,
      engagement: this.engagementState,
      concept: this.concept
    };
  }
}

module.exports = { BktEngine };
