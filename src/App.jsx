import { useState, useEffect } from "react";
import Game from "./Game.jsx";
import { motion } from "framer-motion";
import {
  Code2, Play, Trophy, Settings, Globe,
  ChevronRight, Terminal, Lock, Zap
} from "lucide-react";
import "./App.css";

export default function App() {
  const [language, setLanguage] = useState("Python");
    const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const start = () => setPlaying(true);

    window.addEventListener("codequest:start", start);

    return () => {
      window.removeEventListener("codequest:start", start);
    };
  }, []);

  if (playing) {
    return <Game onExit={() => setPlaying(false)} />;
  }

  return (
    <main className="app">
      <nav className="navbar">
        <div className="brand">
          <span className="brand-icon">C</span>
          CODEQUEST<span className="brand-dot">.</span>
        </div>
        <div className="nav-links">
          <span>EXPLORE</span>
          <span>LEADERBOARD</span>
          <span>PROFILE</span>
        </div>
        <button className="profile">PLAYER 001</button>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <Zap size={14} /> YOUR CODING ADVENTURE STARTS HERE
          </div>

          <h1>
            CODE YOUR
            <br />
            <span>WAY TO</span>
            <br />
            GLORY.
          </h1>

          <p>
            Learn programming by playing. Write real code,
            conquer dangerous worlds and become a coding legend.
          </p>

          <div className="language-label">SELECT YOUR LANGUAGE</div>

          <div className="language-options">
            {["Python", "C++"].map((lang) => (
              <button
                key={lang}
                className={`language ${language === lang ? "active" : ""}`}
                onClick={() => setLanguage(lang)}
              >
                <Code2 size={17} />
                {lang}
                {language === lang && <span>✓</span>}
              </button>
            ))}
          </div>

          <button
            className="start-button"
            onClick={() => window.dispatchEvent(
              new CustomEvent("codequest:start")
            )}
          >
            <Play size={18} fill="currentColor" />
            START ADVENTURE
            <ChevronRight size={20} />
          </button>

          <div className="hero-note">
            NO EXPERIENCE REQUIRED. JUST YOUR CURIOSITY.
          </div>
        </div>

        <motion.div
          className="world-preview"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="world-glow" />
          <div className="world-tag">
            <span className="live-dot" /> WORLD 01 / GREEN VALLEY
          </div>

          <div className="world-art">
            <div className="floating-orb orb-one" />
            <div className="floating-orb orb-two" />
            <div className="island">
              <div className="island-top" />
              <div className="island-body" />
              <div className="tree tree-one">🌳</div>
              <div className="tree tree-two">🌲</div>
              <div className="coin coin-one">✦</div>
              <div className="coin coin-two">✦</div>
              <div className="player-character">◆</div>
            </div>
          </div>

          <div className="world-info">
            <div>
              <h2>THE BEGINNING</h2>
              <p>Your first steps into the coding universe.</p>
            </div>
            <span className="level-badge">LVL 01</span>
          </div>
        </motion.div>
      </section>

      <section className="stats">
        <div><Trophy /><strong>00</strong><span>LEVELS CLEARED</span></div>
        <div><Zap /><strong>000</strong><span>XP EARNED</span></div>
        <div><Terminal /><strong>{language}</strong><span>ACTIVE LANGUAGE</span></div>
        <div><Globe /><strong>01</strong><span>WORLD AVAILABLE</span></div>
      </section>

      <footer>
        <span>CODEQUEST © 2026</span>
        <span>LEARN. CODE. CONQUER.</span>
        <span>POWERED BY CURIOSITY.</span>
      </footer>
    </main>
  );
}
