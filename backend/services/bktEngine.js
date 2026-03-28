'use strict';

/**
 * Bayesian Knowledge Tracing engine.
 *
 * Tracks per-concept mastery using a hidden Markov model with four parameters:
 *   pL0 — prior probability that the student already knows a concept
 *   pT  — probability of learning a concept after one opportunity
 *   pG  — probability of a correct response despite not knowing (guess)
 *   pS  — probability of an incorrect response despite knowing (slip)
 */
class BktEngine {
  constructor(params = {}) {
    this.params = {
      pL0: params.pL0 ?? 0.15,
      pT: params.pT ?? 0.30,
      pG: params.pG ?? 0.20,
      pS: params.pS ?? 0.10,
    };
    /** @type {Record<string, number>} concept name → current P(known) */
    this.concepts = {};
  }

  /**
   * Initialise all concepts for a topic at the prior probability.
   * @param {string[]} conceptNames
   */
  initTopic(conceptNames) {
    this.concepts = Object.fromEntries(
      conceptNames.map((name) => [name, this.params.pL0])
    );
  }

  /**
   * Update mastery for a single concept after an observed response.
   * @param {string} name
   * @param {boolean} correct
   * @returns {number} updated P(known)
   */
  updateConcept(name, correct) {
    if (!(name in this.concepts)) {
      this.concepts[name] = this.params.pL0;
    }
    const { pT, pG, pS } = this.params;
    const pL = this.concepts[name];

    // P(evidence | L) and P(evidence | ¬L)
    const pEvidenceKnows = correct ? 1 - pS : pS;
    const pEvidenceNotKnows = correct ? pG : 1 - pG;

    // Bayes update
    const pEvidence = pL * pEvidenceKnows + (1 - pL) * pEvidenceNotKnows;
    const posterior = (pL * pEvidenceKnows) / pEvidence;

    // Add learning transition
    this.concepts[name] = posterior + (1 - posterior) * pT;
    return this.concepts[name];
  }

  /**
   * Nudge all concepts slightly based on engagement.
   * Low engagement (1–2): very slight decay — attention affects retention.
   * High engagement (4): micro-boost — active attention helps consolidation.
   * @param {number} level 1–4
   */
  updateEngagement(level) {
    const factor = level <= 2 ? 0.98 : level === 4 ? 1.005 : 1.0;
    Object.keys(this.concepts).forEach((name) => {
      this.concepts[name] = Math.min(0.99, Math.max(0.05, this.concepts[name] * factor));
    });
  }

  /** @returns {Record<string, number>} snapshot of all concept mastery values */
  getState() {
    return { ...this.concepts };
  }
}

module.exports = { BktEngine };
