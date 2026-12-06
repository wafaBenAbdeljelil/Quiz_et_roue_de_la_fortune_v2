/**
 * Rendu et animation de la roue sur un canvas.
 *
 * Le canvas est dimensionné par le CSS ; ce module se cale dessus à chaque
 * redimensionnement et tient compte de la densité de pixels de l'écran, pour
 * rester net aussi bien sur une borne tactile que sur un téléphone.
 */

import { COULEURS_SECTEUR, COULEURS_TEXTE, melanger } from '../domaine/roue.js';

const DUREE_ROTATION_MS = 4200;

export class RoueCanvas {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.lots = [];
    this.angle = 0;
    this.enRotation = false;
    this.rayon = 0;

    this.observateur = new ResizeObserver(() => this.ajusterTaille());
    this.observateur.observe(canvas);
    this.ajusterTaille();
  }

  /** Aligne la résolution du canvas sur sa taille affichée. */
  ajusterTaille() {
    const cote = Math.round(this.canvas.clientWidth);
    if (cote <= 0) return;
    const densite = Math.min(window.devicePixelRatio || 1, 2);
    const pixels = Math.round(cote * densite);
    if (this.canvas.width !== pixels) {
      this.canvas.width = pixels;
      this.canvas.height = pixels;
    }
    this.rayon = pixels / 2;
    this.dessiner();
  }

  /** Installe les lots, mélangés, et remet l'aiguille à zéro (R4.8). */
  preparer(lots) {
    this.lots = melanger(lots);
    this.angle = 0;
    this.enRotation = false;
    this.dessiner();
    return this.lots;
  }

  dessiner() {
    const { ctx } = this;
    const n = this.lots.length;
    const rayon = this.rayon;
    if (!rayon) return;

    ctx.clearRect(0, 0, rayon * 2, rayon * 2);
    if (n === 0) return;

    const secteur = (2 * Math.PI) / n;
    // Les tailles de texte suivent le diamètre réel : lisible partout.
    const taillePolice = Math.max(11, Math.round(rayon * (n > 8 ? 0.058 : 0.072)));

    for (let k = 0; k < n; k++) {
      const debut = this.angle + k * secteur;

      ctx.beginPath();
      ctx.moveTo(rayon, rayon);
      ctx.arc(rayon, rayon, rayon - 4, debut, debut + secteur);
      ctx.closePath();
      ctx.fillStyle = COULEURS_SECTEUR[k % COULEURS_SECTEUR.length];
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.save();
      ctx.translate(rayon, rayon);
      ctx.rotate(debut + secteur / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = COULEURS_TEXTE[k % COULEURS_TEXTE.length];
      ctx.font = `700 ${taillePolice}px 'Segoe UI', Arial, sans-serif`;
      this.#ecrireLibelle(this.lots[k].libelle, rayon - taillePolice * 1.4, taillePolice);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(rayon, rayon, rayon - 4, 0, 2 * Math.PI);
    ctx.lineWidth = Math.max(4, rayon * 0.026);
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  }

  /** Écrit un libellé sur plusieurs lignes, sans jamais déborder du secteur. */
  #ecrireLibelle(texte, x, taillePolice) {
    const { ctx } = this;
    const mots = String(texte).split(' ');
    const lignes = [];
    let courante = '';

    for (const mot of mots) {
      const essai = `${courante} ${mot}`.trim();
      if (essai.length > 14 && courante) {
        lignes.push(courante);
        courante = mot;
      } else {
        courante = essai;
      }
    }
    if (courante) lignes.push(courante);

    const hauteurLigne = taillePolice * 1.02;
    let y = (-(lignes.length - 1) * hauteurLigne) / 2;
    for (const ligne of lignes) {
      ctx.fillText(ligne, x, y + taillePolice * 0.33);
      y += hauteurLigne;
    }
  }

  /**
   * Tire un lot au hasard parmi ceux affichés et anime la roue jusqu'à lui.
   * @param {(lot: object) => void} surFin
   */
  tourner(surFin) {
    if (this.enRotation || this.lots.length === 0) return;
    this.enRotation = true;

    const indexGagnant = Math.floor(Math.random() * this.lots.length);
    const secteur = (2 * Math.PI) / this.lots.length;
    const cible = -Math.PI / 2 - (indexGagnant * secteur + secteur / 2);
    const depart = this.angle;
    const tours = 6 + Math.floor(Math.random() * 3);
    const ecart = (((cible - depart) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const arrivee = depart + tours * 2 * Math.PI + ecart;

    const animationReduite = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (animationReduite) {
      this.angle = cible;
      this.dessiner();
      this.enRotation = false;
      surFin(this.lots[indexGagnant]);
      return;
    }

    const debut = performance.now();
    const image = (maintenant) => {
      const avancement = Math.min(1, (maintenant - debut) / DUREE_ROTATION_MS);
      const attenuation = 1 - Math.pow(1 - avancement, 3);
      this.angle = depart + (arrivee - depart) * attenuation;
      this.dessiner();
      if (avancement < 1) {
        requestAnimationFrame(image);
      } else {
        this.enRotation = false;
        surFin(this.lots[indexGagnant]);
      }
    };
    requestAnimationFrame(image);
  }

  detruire() {
    this.observateur.disconnect();
  }
}
