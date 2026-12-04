  'use strict';
  const E = window.TBEngine, C = window.TBContent, X = window.TBExplain, ST = window.TBStrategies;
  // the child-facing worked steps: plain words with the engine's numbers when written (explain.js), else the engine's own steps
  // several steps read as one: each ends with a stop, joined by spaces (no doubled stops)
  const joinSteps = (arr) => arr.map((x) => (/[.?!]$/.test(String(x).trim()) ? String(x).trim() : String(x).trim() + '.')).join(' ');
  const plainSteps = (item) => { const src = item && item.format === 'stepfill' && item.base ? item.base : item; const x = X && X.explain(src); return x ? x.say : (src.steps || []); };
  const KEY = 'tenbright-mvp-v1';
  const NOTICE_VERSION = 'Privacy notice v1.5, December 4, 2026';
  // Discovery Adventure (Tenbright 2.0): Pip's words for the starting walk
  const ADV = {
    intro: "Hi, I'm Pip! I'm a helper made by the Tenbright team using a computer, and my voice is made by a computer too. Welcome, Math Explorer! Let's go on a number adventure. I'll give you some puzzles. Some will be easy. Some may be tricky. That's okay! Every puzzle helps me learn how to help you.",
    back: "Welcome back, Math Explorer! I saved your place in the adventure. Let's keep going.",
    rest: 'You can keep going, or take a break. I will save your place.',
    found: 'We also found some skills to practice. Let\'s build them together!'
  };
  const gentleStart = (ch) => !!(ch && ch.feel && (ch.feel.enjoy === 'notyet' || ch.feel.confidence === 'worried'));
  const consentCurrent = () => !!(S.parent && S.parent.notice === NOTICE_VERSION);
  // what a feature may keep depends on the notice version the parent agreed to: Maker Island needs v1.4 or later, saved
  // worksheets v1.5 or later (Dec 4, 2026). A parent on v1.4 keeps their island while the newer feature waits for v1.5.
  const noticeAtLeast = (v) => { const m = /v(\d+)\.(\d+)/.exec((S.parent && S.parent.notice) || ''); return !!m && +m[1] + +m[2] / 10 >= v - 1e-9; };
  document.documentElement.lang = 'en';
  const app = document.getElementById('app');

