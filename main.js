(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  /* Toast helper */
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    requestAnimationFrame(() => toastEl.classList.add("is-shown"));
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-shown");
      window.setTimeout(() => {
        toastEl.hidden = true;
      }, 220);
    }, 2000);
  };

  /* Light / Dark theme toggle */
  const themeToggle = document.getElementById("themeToggle");
  const themeColorMeta = document.getElementById("themeColorMeta");

  const applyTheme = (theme, announce = false) => {
    document.documentElement.setAttribute("data-theme", theme);
    if (themeToggle) {
      const isDark = theme === "dark";
      themeToggle.setAttribute("aria-pressed", String(isDark));
      themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    }
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", theme === "dark" ? "#0d101b" : "#ffffff");
    }
    if (announce) {
      try {
        localStorage.setItem("theme", theme);
      } catch {}
      showToast(theme === "dark" ? "Dark mode enabled" : "Light mode enabled");
    }
  };

  applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light", false);

  if (themeToggle) {
    themeToggle.addEventListener("click", (event) => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";

      if (reducedMotion) {
        applyTheme(next, true);
        return;
      }

      /* Compute circular reveal origin at the center of the toggle button */
      const rect = themeToggle.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      if (typeof document.startViewTransition === "function") {
        const transition = document.startViewTransition(() => {
          applyTheme(next, true);
        });

        transition.ready.then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${maxRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 780,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            }
          );
        }).catch(() => {});
      } else {
        document.documentElement.classList.add("is-theme-transitioning");
        applyTheme(next, true);
        window.setTimeout(() => {
          document.documentElement.classList.remove("is-theme-transitioning");
        }, 720);
      }
    });
  }

  /* Header scroll state, scroll progress, active nav link */
  const header = document.getElementById("siteHeader");
  const scrollProgress = document.getElementById("scrollProgress");
  const navLinks = Array.from(document.querySelectorAll("[data-nav-link]"));
  const sections = navLinks
    .map((link) => document.getElementById(link.dataset.navLink))
    .filter(Boolean);

  const onScroll = () => {
    const y = window.scrollY;
    if (header) header.classList.toggle("is-scrolled", y > 20);

    if (scrollProgress) {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollProgress.style.transform = `scaleX(${Math.min(1, Math.max(0, y / max))})`;
    }

    if (sections.length > 0) {
      let currentId = "";
      for (const sec of sections) {
        if (y >= sec.offsetTop - 220) currentId = sec.id;
      }
      navLinks.forEach((link) => {
        link.classList.toggle("is-current", link.dataset.navLink === currentId);
      });
    }
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Mobile menu */
  const menuToggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener("click", () => {
      const expanded = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!expanded));
      mobileNav.hidden = expanded;
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuToggle.setAttribute("aria-expanded", "false");
        mobileNav.hidden = true;
      });
    });
  }

  /* Interactive hero console (Terminal + Playable RPS, textContent only) */
  const consoleTabs = Array.from(document.querySelectorAll("[data-console-tab]"));
  const consolePanelTerm = document.getElementById("consolePanelTerm");
  const consolePanelRps = document.getElementById("consolePanelRps");

  if (consoleTabs.length > 0 && consolePanelTerm && consolePanelRps) {
    const activateConsoleTab = (tab) => {
      const target = tab.dataset.consoleTab;
      consoleTabs.forEach((btn) => {
        const selected = btn === tab;
        btn.setAttribute("aria-selected", String(selected));
      });
      consolePanelTerm.hidden = target !== "term";
      consolePanelRps.hidden = target !== "rps";
    };
    consoleTabs.forEach((tab) => {
      tab.addEventListener("click", () => activateConsoleTab(tab));
    });
  }

  const consoleOutput = document.getElementById("consoleOutput");
  const consoleForm = document.getElementById("consoleForm");
  const consoleInput = document.getElementById("consoleInput");

  if (consoleOutput && consoleForm && consoleInput) {
    const history = [];
    let historyPos = -1;

    const appendLine = (text, cls = "") => {
      const p = document.createElement("p");
      p.className = cls ? `term-line ${cls}` : "term-line";
      p.textContent = text;
      consoleOutput.appendChild(p);
      consoleOutput.scrollTop = consoleOutput.scrollHeight;
    };

    const commands = {
      help: [
        "Commands: whoami, journey, skills, projects, education, contact, clear",
        "Tip: click any command button below or switch to Play RPS.",
      ],
      whoami: [
        "Matta Naveen",
        "Native: Visakhapatnam",
        "Role: Multi-Cloud Infrastructure Analyst at Cognizant",
        "Current focus: AWS cloud and its compute services",
      ],
      journey: [
        "Visakhapatnam -> Native hometown & B.Sc. (2021-2024)",
        "Visakhapatnam -> Concentrix, Advisor - I (May 2024 - Sept. 2025)",
        "Remote -> Teamware Solutions, Amazon LMAQ (Sept. 2025 - Jan. 2026)",
        "Chennai -> Cognizant (Feb. 2026 - June 2026)",
        "Hyderabad -> Cognizant (June 2026 - Present)",
      ],
      work: [
        "Cognizant: Feb. 2026 - Present (Chennai -> Hyderabad)",
        "Teamware Solutions (Amazon LMAQ): Sept. 2025 - Jan. 2026 (Remote)",
        "Concentrix: May 2024 - Sept. 2025 (Visakhapatnam)",
      ],
      skills: [
        "Infra & Cloud: Windows Server 2022, Linux, VMware vSphere, Hyper-V, AWS, Azure, Networking, Active Directory, Storage & Backup, PowerShell",
        "Programming & Web: Python, C, Java, JavaScript, HTML, CSS, React, MySQL, Oracle PL/SQL",
        "Tools & Ops: Git, GitHub, VS Code, Excel, MS Word, Ticketing systems",
      ],
      projects: [
        "Multi Cloud Infrastructure Lab",
        "RepoFinder, WhatIfIPO, Streevastras",
        "YouTube Static Clone, Rock Paper Scissors, Landing Page",
        "Calculator, Temperature Calculator, Facebook Login Layout Study, Portfolio v1",
      ],
      education: [
        "B.Sc. in Computer Science (Statistics), Aditya Degree College, Andhra University (2021-2024)",
        "Intermediate (MPC), Narayana Junior College (2019-2021)",
      ],
      contact: [
        "Email: kumarnaveen8901@gmail.com",
        "GitHub: github.com/Naveen0735",
        "LinkedIn: linkedin.com/in/matta-naveen-4422a3262",
      ],
    };

    const runCommand = (raw) => {
      const cmd = raw.trim().toLowerCase();
      if (!cmd) return;
      history.unshift(cmd);
      historyPos = -1;

      if (cmd === "clear") {
        consoleOutput.replaceChildren();
        appendLine("Cleared. Type help to see commands.", "is-muted");
        return;
      }

      appendLine(`$ ${cmd}`, "is-cmd");
      if (commands[cmd]) {
        commands[cmd].forEach((line) => appendLine(line));
      } else {
        appendLine(`Unknown command: ${cmd}. Try "help".`, "is-muted");
      }
    };

    appendLine("Welcome! Try a command to explore my background:", "is-muted");
    runCommand("whoami");

    consoleForm.addEventListener("submit", (event) => {
      event.preventDefault();
      runCommand(consoleInput.value);
      consoleInput.value = "";
    });

    consoleInput.addEventListener("keydown", (event) => {
      if (event.key === "ArrowUp" && history.length > 0) {
        event.preventDefault();
        historyPos = Math.min(history.length - 1, historyPos + 1);
        consoleInput.value = history[historyPos];
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        historyPos = Math.max(-1, historyPos - 1);
        consoleInput.value = historyPos === -1 ? "" : history[historyPos];
      }
    });

    document.querySelectorAll("[data-cmd]").forEach((btn) => {
      btn.addEventListener("click", () => {
        runCommand(btn.dataset.cmd);
        consoleInput.focus();
      });
    });
  }

  /* Playable Rock Paper Scissors mini-game */
  const rpsButtons = Array.from(document.querySelectorAll("[data-move]"));
  const rpsResult = document.getElementById("rpsResult");
  const rpsScore = document.getElementById("rpsScore");
  const rpsReset = document.getElementById("rpsReset");

  if (rpsButtons.length > 0 && rpsResult && rpsScore && rpsReset) {
    const score = { wins: 0, losses: 0, ties: 0 };
    const moves = ["rock", "paper", "scissors"];
    const beats = { rock: "scissors", paper: "rock", scissors: "paper" };

    const updateScore = () => {
      rpsScore.textContent = `Wins: ${score.wins}  Losses: ${score.losses}  Ties: ${score.ties}`;
    };

    rpsButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const player = btn.dataset.move;
        const computer = moves[Math.floor(Math.random() * moves.length)];
        let outcome = "";
        if (player === computer) {
          score.ties += 1;
          outcome = `Tie! Both picked ${player}.`;
        } else if (beats[player] === computer) {
          score.wins += 1;
          outcome = `You win! ${player} beats ${computer}.`;
        } else {
          score.losses += 1;
          outcome = `You lose. ${computer} beats ${player}.`;
        }
        rpsResult.textContent = outcome;
        updateScore();
      });
    });

    rpsReset.addEventListener("click", () => {
      score.wins = 0;
      score.losses = 0;
      score.ties = 0;
      rpsResult.textContent = "Score reset. Pick your move!";
      updateScore();
    });
  }

  /* Enhanced cursor glow, trailing ring, click ripple, magnetic pull, card tilt */
  if (finePointer && !reducedMotion) {
    const ambient = document.getElementById("cursorAmbient");
    const dot = document.getElementById("cursorDot");
    const ring = document.getElementById("cursorRing");
    const label = document.getElementById("cursorLabel");
    const heroGlow = document.getElementById("heroGlow");
    const heroGrid = document.querySelector(".hero-grid-bg");

    if (ambient && dot && ring && label) {
      document.body.classList.add("has-custom-cursor");
      let mx = -200;
      let my = -200;
      let rx = -200;
      let ry = -200;
      let gx = -200;
      let gy = -200;

      window.addEventListener(
        "pointermove",
        (event) => {
          mx = event.clientX;
          my = event.clientY;
          dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;

          if (heroGlow) {
            const xPct = (mx / window.innerWidth) * 100;
            const yPct = Math.min(100, (my / window.innerHeight) * 100);
            heroGlow.style.setProperty("--gx", `${xPct}%`);
            heroGlow.style.setProperty("--gy", `${yPct}%`);
          }

          if (heroGrid) {
            const ox = ((mx / window.innerWidth) - 0.5) * -18;
            const oy = ((my / window.innerHeight) - 0.5) * -14;
            heroGrid.style.setProperty("--grid-x", `${ox.toFixed(1)}px`);
            heroGrid.style.setProperty("--grid-y", `${oy.toFixed(1)}px`);
          }
        },
        { passive: true }
      );

      const animateCursor = () => {
        rx += (mx - rx) * 0.17;
        ry += (my - ry) * 0.17;
        gx += (mx - gx) * 0.08;
        gy += (my - gy) * 0.08;
        ring.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0)`;
        ambient.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0)`;
        requestAnimationFrame(animateCursor);
      };
      requestAnimationFrame(animateCursor);

      window.addEventListener("pointerdown", (event) => {
        ring.classList.add("is-down");
        const ripple = document.createElement("span");
        ripple.className = "click-ripple";
        ripple.style.left = `${event.clientX}px`;
        ripple.style.top = `${event.clientY}px`;
        document.body.appendChild(ripple);
        window.setTimeout(() => ripple.remove(), 540);
      });

      window.addEventListener("pointerup", () => {
        ring.classList.remove("is-down");
      });

      const interactiveSelector = "a, button, [role='button'], input, textarea, .skill-chip, [data-cursor]";
      document.addEventListener("pointerover", (event) => {
        const target = event.target.closest(interactiveSelector);
        if (!target) {
          ring.classList.remove("is-active", "is-labeled");
          label.textContent = "";
          return;
        }
        const cue = target.dataset.cursorText;
        if (cue) {
          label.textContent = cue;
          ring.classList.add("is-labeled");
          ring.classList.remove("is-active");
        } else {
          label.textContent = "";
          ring.classList.add("is-active");
          ring.classList.remove("is-labeled");
        }
      });

      document.addEventListener("pointerleave", () => {
        ring.classList.remove("is-active", "is-labeled");
      });
    }

    /* Magnetic pull */
    document.querySelectorAll(".magnetic").forEach((el) => {
      el.addEventListener("pointermove", (event) => {
        const rect = el.getBoundingClientRect();
        const x = (event.clientX - (rect.left + rect.width / 2)) * 0.16;
        const y = (event.clientY - (rect.top + rect.height / 2)) * 0.2;
        el.style.transform = `translate3d(${Math.max(-6, Math.min(6, x)).toFixed(2)}px, ${Math.max(-5, Math.min(5, y)).toFixed(2)}px, 0)`;
      });
      el.addEventListener("pointerleave", () => {
        el.style.transform = "";
      });
    });

    /* Spotlight & gentle tilt on cards */
    document.querySelectorAll(".interactive-surface").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const lx = event.clientX - rect.left;
        const ly = event.clientY - rect.top;
        card.style.setProperty("--mx", `${lx.toFixed(1)}px`);
        card.style.setProperty("--my", `${ly.toFixed(1)}px`);

        if (card.classList.contains("tilt-card")) {
          const rx = (ly / rect.height - 0.5) * -5;
          const ry = (lx / rect.width - 0.5) * 5;
          card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
          card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
        }
      });

      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* Reusable keyboard-accessible underline tab helper */
  const setupTabs = ({ tabSelector, indicatorId, itemSelector, dataAttr, itemAttr }) => {
    const tabs = Array.from(document.querySelectorAll(tabSelector));
    const indicator = document.getElementById(indicatorId);
    const items = Array.from(document.querySelectorAll(itemSelector));
    if (tabs.length === 0) return;

    const moveIndicator = () => {
      const active = tabs.find((t) => t.getAttribute("aria-selected") === "true");
      if (!active || !indicator) return;
      indicator.style.width = `${active.offsetWidth}px`;
      indicator.style.transform = `translateX(${active.offsetLeft}px)`;
    };

    const activate = (tab) => {
      const value = tab.dataset[dataAttr];
      tabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute("aria-selected", String(selected));
        t.setAttribute("tabindex", selected ? "0" : "-1");
      });
      items.forEach((el) => {
        const list = (el.dataset[itemAttr] || "").split(/\s+/);
        const show = value === "all" || list.includes(value);
        el.hidden = !show;
        if (show && !reducedMotion) {
          el.classList.remove("is-filtered-in");
          void el.offsetWidth;
          el.classList.add("is-filtered-in");
        }
      });
      moveIndicator();
    };

    tabs.forEach((tab, idx) => {
      tab.setAttribute("tabindex", tab.getAttribute("aria-selected") === "true" ? "0" : "-1");
      tab.addEventListener("click", () => activate(tab));
      tab.addEventListener("keydown", (event) => {
        let next = idx;
        if (event.key === "ArrowRight") next = (idx + 1) % tabs.length;
        else if (event.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;
        event.preventDefault();
        activate(tabs[next]);
        tabs[next].focus();
      });
    });

    moveIndicator();
    window.addEventListener("resize", moveIndicator);
  };

  setupTabs({
    tabSelector: ".filter-tab",
    indicatorId: "filterIndicator",
    itemSelector: "[data-category]",
    dataAttr: "filter",
    itemAttr: "category",
  });

  setupTabs({
    tabSelector: ".skill-tab",
    indicatorId: "skillIndicator",
    itemSelector: "[data-skill-group]",
    dataAttr: "skillFilter",
    itemAttr: "skillGroup",
  });

  /* Project details dialog with Prev / Next keyboard navigation */
  const projectOrder = [
    "cloud-lab",
    "repofinder",
    "whatifipo",
    "streevastras",
    "youtube-clone",
    "rock-paper-scissors",
    "landing-page",
    "calculator",
    "temp-calculator",
    "facebook-clone",
    "portfolio-v1",
  ];

  const projects = {
    "cloud-lab": {
      meta: "Multi-cloud infrastructure lab",
      title: "Multi Cloud Infrastructure Lab",
      lead:
        "Hands-on enterprise infrastructure practice configuring virtualized environments, operating systems, core networking, and cloud service fundamentals.",
      image: "assets/cloud-lab.jpg",
      alt: "Architectural model of server blocks representing Multi Cloud Infrastructure Lab",
      highlights: [
        "Configured virtual machines using VMware vSphere and Hyper-V for infrastructure administration exercises.",
        "Practiced Windows Server 2022, Linux, Active Directory, storage, and backup workflows.",
        "Explored AWS and Azure fundamentals alongside Python and PowerShell scripting.",
      ],
      stack: "VMware vSphere, Hyper-V, Windows Server 2022, Linux, AWS, Azure, Networking, Active Directory, PowerShell, Python.",
      liveUrl: "",
      repoUrl: "https://github.com/Naveen0735",
    },
    repofinder: {
      meta: "Web app",
      title: "RepoFinder",
      lead:
        "Paste any public website URL to inspect page metadata, run multi-strategy GitHub searches, and surface possible matching repositories with neutral reasons, confidence scores, and license badges. Built using AI-assisted vibe coding.",
      image: "assets/repofinder.jpg",
      alt: "Screenshot of RepoFinder tool for finding public GitHub repositories related to a website",
      highlights: [
        "Helps find public GitHub repositories that may relate to a website.",
        "Respects robots.txt and SSRF guards while extracting public metadata signals.",
        "Uses the official GitHub API with optional keyword hints to score possible matches.",
        "Results are always framed as possible matches, never claims of ownership or copying.",
      ],
      stack: "HTML, CSS, JavaScript, Node.js (ES modules), official GitHub API, Vercel functions.",
      liveUrl: "https://repofinder-murex.vercel.app/",
      repoUrl: "https://github.com/Naveen0735/Repofinder",
      repoLabel: "View source code",
    },
    whatifipo: {
      meta: "Web app",
      title: "WhatIfIPO",
      lead:
        "Shows what an investment in an Indian IPO would be worth. Built using AI-assisted vibe coding. IPO details come from Chittorgarh and prices from Yahoo Finance, with a stored backup. Not financial advice.",
      image: "assets/whatifipo.jpg",
      alt: "Screenshot of WhatIfIPO Indian IPO investment calculator homepage",
      highlights: [
        "Pick an IPO and enter an investment amount.",
        "Compare invested, listing, and current value in a chart.",
        "Download the result as an image.",
        "Browse all and upcoming IPOs.",
      ],
      stack: "React, Vite, Tailwind CSS, TanStack Query, Recharts, Vercel functions.",
      liveUrl: "https://whatifipo.vercel.app",
      repoUrl: "https://github.com/Naveen0735/WhatifIPO",
      repoLabel: "View source code",
    },
    streevastras: {
      meta: "Web app",
      title: "Streevastras",
      lead:
        "Website for a ladies clothing store, made for a local brand vendor. Built using AI-assisted vibe coding.",
      image: "assets/streevastras.jpg",
      alt: "Screenshot of Streevastras ladies clothing boutique storefront",
      highlights: [
        "Storefront navigation across Home, Shop All, Kurta Sets, Sarees, and Dupattas.",
        "Shopping bag and checkout flow.",
        "Login and admin routes.",
      ],
      stack: "Next.js, React, TypeScript, Tailwind CSS, Supabase.",
      liveUrl: "https://streevastras.vercel.app/",
      repoUrl: "",
    },
    "youtube-clone": {
      meta: "UI clone",
      title: "YouTube Static Clone",
      lead:
        "A static recreation of the YouTube landing page focusing on responsive multi-column grids, navigation bar alignment, and consistent video card proportions.",
      image: "assets/youtube-clone.jpg",
      alt: "Screenshot of YouTube Static Clone homepage",
      highlights: [
        "Structured top search header, sidebar navigation rail, and responsive video thumbnail grid.",
        "Practiced modern CSS flexbox and grid layout techniques across desktop viewports.",
        "Optimized screenshot asset from 994 KB down to 114 KB for fast page loads.",
      ],
      stack: "HTML, CSS, JavaScript.",
      liveUrl: "https://youtube-clone-nine-liard.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
    },
    "rock-paper-scissors": {
      meta: "Browser game",
      title: "Rock Paper Scissors",
      lead:
        "An interactive browser game allowing players to compete against the computer with live score tracking and instant visual round outcomes.",
      image: "assets/rock-paper-scissors.jpg",
      alt: "Screenshot of Rock Paper Scissors browser game",
      highlights: [
        "Implemented randomized opponent selection and win/loss/tie evaluation logic.",
        "Updated DOM elements in real time for move feedback and cumulative scores.",
        "Added a reset control to clear score state cleanly.",
      ],
      stack: "JavaScript, HTML, CSS, DOM manipulation.",
      liveUrl: "https://naveen0735.github.io/rockpaperscissors/",
      repoUrl: "https://github.com/Naveen0735",
    },
    "landing-page": {
      meta: "UI build",
      title: "Landing Page",
      lead:
        "A promotional landing page built to practice visual hierarchy, section rhythm, and introductory animation timing.",
      image: "assets/landing-page.jpg",
      alt: "Screenshot of Landing Page web project",
      highlights: [
        "Focused on clean hero composition and balanced section layout.",
        "Explored scroll entrance sequencing and responsive spacing.",
      ],
      stack: "HTML, CSS, GSAP basics.",
      liveUrl: "https://landing-page-orcin-rho.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
    },
    calculator: {
      meta: "Web utility",
      title: "Calculator",
      lead:
        "A compact arithmetic calculator built in the browser for quick everyday calculations with straightforward keypad layout.",
      image: "assets/calculator.jpg",
      alt: "Screenshot of Calculator web app",
      highlights: [
        "Built interactive numeric and operator button controls with instant display updates.",
        "Practiced clean layout alignment and input handling in vanilla JavaScript.",
      ],
      stack: "HTML, CSS, JavaScript.",
      liveUrl: "https://calculator-pi-lilac.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
    },
    "temp-calculator": {
      meta: "Web utility",
      title: "Temperature Calculator",
      lead:
        "A simple unit conversion utility converting temperature readings between Celsius, Fahrenheit, and Kelvin.",
      image: "assets/temp-calculator.jpg",
      alt: "Screenshot of Temperature Calculator web app",
      highlights: [
        "Implemented accurate temperature conversion formulas in JavaScript.",
        "Kept form controls minimal and easy to read on first load.",
      ],
      stack: "HTML, CSS, JavaScript.",
      liveUrl: "https://temperature-calculator-eight.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
    },
    "facebook-clone": {
      meta: "Static UI study",
      title: "Facebook Login Layout Study",
      lead:
        "A non-functional static HTML and CSS layout exercise created to sharpen two-column alignment, form spacing, and color contrast fundamentals. The live external link is intentionally omitted so it never imitates a live brand login screen or collects passwords.",
      image: "assets/facebook-clone.jpg",
      alt: "Screenshot of static two-column login layout exercise",
      highlights: [
        "Practiced two-column layout alignment, spacing, and contrast in HTML and CSS.",
        "Kept purely as a static visual study with no live login link or credential collection.",
      ],
      stack: "HTML, CSS.",
      liveUrl: "",
      repoUrl: "",
    },
    "portfolio-v1": {
      meta: "Archive build",
      title: "Portfolio Page v1",
      lead:
        "An earlier version of Matta Naveen's personal portfolio site showcasing foundational front-end layouts and learning milestones.",
      image: "assets/portfolio-v1.jpg",
      alt: "Screenshot of earlier personal portfolio page",
      highlights: [
        "Served as an early milestone practicing full-page section layout.",
        "Replaced by this structured rebuild with security headers and server-side form validation.",
      ],
      stack: "HTML, CSS, GSAP.",
      liveUrl: "https://portfolio-drab-nine-86.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
    },
  };

  const dialog = document.getElementById("caseDialog");
  let currentProjectIndex = 0;

  if (dialog) {
    const dialogClose = document.getElementById("dialogClose");
    const dialogPrev = document.getElementById("dialogPrev");
    const dialogNext = document.getElementById("dialogNext");
    const dialogMeta = document.getElementById("dialogMeta");
    const dialogTitle = document.getElementById("dialogTitle");
    const dialogLead = document.getElementById("dialogLead");
    const dialogImage = document.getElementById("dialogImage");
    const dialogHighlights = document.getElementById("dialogHighlights");
    const dialogStack = document.getElementById("dialogStack");
    const dialogLiveLink = document.getElementById("dialogLiveLink");
    const dialogRepoLink = document.getElementById("dialogRepoLink");

    const renderProject = (id) => {
      const item = projects[id];
      if (!item) return;
      currentProjectIndex = projectOrder.indexOf(id);

      dialogMeta.textContent = `${item.meta} (${currentProjectIndex + 1} / ${projectOrder.length})`;
      dialogTitle.textContent = item.title;
      dialogLead.textContent = item.lead;
      dialogImage.src = item.image;
      dialogImage.alt = item.alt;
      dialogStack.textContent = item.stack;

      if (item.repoUrl) {
        dialogRepoLink.hidden = false;
        dialogRepoLink.href = item.repoUrl;
        dialogRepoLink.textContent = item.repoLabel || "Browse GitHub";
      } else {
        dialogRepoLink.hidden = true;
      }

      dialogHighlights.replaceChildren();
      item.highlights.forEach((line) => {
        const li = document.createElement("li");
        li.textContent = line;
        dialogHighlights.append(li);
      });

      if (item.liveUrl) {
        dialogLiveLink.hidden = false;
        dialogLiveLink.href = item.liveUrl;
      } else {
        dialogLiveLink.hidden = true;
      }
    };

    const openProject = (id) => {
      renderProject(id);
      if (!dialog.open) dialog.showModal();
    };

    const stepProject = (delta) => {
      const nextIdx = (currentProjectIndex + delta + projectOrder.length) % projectOrder.length;
      renderProject(projectOrder[nextIdx]);
    };

    document.querySelectorAll("[data-open-project]").forEach((el) => {
      el.addEventListener("click", () => openProject(el.dataset.openProject));
      if (el.getAttribute("role") === "button") {
        el.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            openProject(el.dataset.openProject);
          }
        });
      }
    });

    if (dialogPrev) dialogPrev.addEventListener("click", () => stepProject(-1));
    if (dialogNext) dialogNext.addEventListener("click", () => stepProject(1));
    dialogClose.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") stepProject(-1);
      if (event.key === "ArrowRight") stepProject(1);
    });
  }

  /* Copy email action */
  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const value = button.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        showToast("Email address copied");
      } catch {
        showToast(value);
      }
    });
  });

  /* Contact form wired to hardened /api/contact endpoint */
  const contactForm = document.getElementById("contactForm");
  const formFeedback = document.getElementById("formFeedback");
  const submitBtn = document.getElementById("submitBtn");
  const turnstileWidget = document.getElementById("turnstileWidget");
  let turnstileToken = "";

  /* Load Cloudflare Turnstile only when data-sitekey is configured */
  if (turnstileWidget && turnstileWidget.dataset.sitekey) {
    turnstileWidget.hidden = false;
    window.onTurnstileSuccess = (token) => {
      turnstileToken = String(token || "");
    };
    window.onTurnstileExpired = () => {
      turnstileToken = "";
    };
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
    turnstileWidget.classList.add("cf-turnstile");
    turnstileWidget.setAttribute("data-callback", "onTurnstileSuccess");
    turnstileWidget.setAttribute("data-expired-callback", "onTurnstileExpired");
  }

  if (contactForm && formFeedback && submitBtn) {
    contactForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      formFeedback.classList.remove("is-error");

      const name = document.getElementById("contactName").value.trim();
      const email = document.getElementById("contactEmail").value.trim();
      const message = document.getElementById("contactMessage").value.trim();
      const website = document.getElementById("contactWebsite").value;

      if (name.length < 2 || name.length > 80) {
        formFeedback.classList.add("is-error");
        formFeedback.textContent = "Please enter your name (2 to 80 characters).";
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        formFeedback.classList.add("is-error");
        formFeedback.textContent = "Please enter a valid email address.";
        return;
      }

      if (message.length < 10 || message.length > 2000) {
        formFeedback.classList.add("is-error");
        formFeedback.textContent = "Please write a short message (10 to 2000 characters).";
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Sending...";
      formFeedback.textContent = "";

      const payload = { name, email, message, website };
      if (turnstileToken) {
        payload.turnstileToken = turnstileToken;
      }

      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const data = await response.json().catch(() => ({}));

        if (response.ok) {
          formFeedback.textContent = data.message || "Message sent. Thank you for reaching out.";
          contactForm.reset();
          turnstileToken = "";
          if (window.turnstile && typeof window.turnstile.reset === "function") {
            window.turnstile.reset();
          }
        } else {
          formFeedback.classList.add("is-error");
          formFeedback.textContent =
            data.error || "Unable to send message right now. Please email kumarnaveen8901@gmail.com directly.";
        }
      } catch {
        formFeedback.classList.add("is-error");
        formFeedback.textContent =
          "Could not reach the message service. Please email kumarnaveen8901@gmail.com directly.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Send message";
      }
    });
  }

  /* Experience scroll-drawn yellow timeline & active job highlight */
  const timeline = document.querySelector(".timeline");
  const timelineRows = Array.from(document.querySelectorAll(".timeline-row"));
  if (timeline && timelineRows.length > 0 && !reducedMotion) {
    timeline.classList.add("has-rail");
    const rail = document.createElement("div");
    rail.className = "timeline-rail";
    rail.setAttribute("aria-hidden", "true");
    const fill = document.createElement("div");
    fill.className = "timeline-rail-fill";
    rail.appendChild(fill);
    timeline.prepend(rail);

    let rafId = null;
    const updateTimeline = () => {
      rafId = null;
      const rect = timeline.getBoundingClientRect();
      const triggerY = window.innerHeight * 0.68;
      const progress = Math.min(1, Math.max(0, (triggerY - rect.top) / Math.max(1, rect.height)));
      fill.style.setProperty("--tl-progress", progress.toFixed(4));

      timelineRows.forEach((row) => {
        const r = row.getBoundingClientRect();
        row.classList.toggle("is-active", r.top + 40 <= triggerY);
      });
    };

    const scheduleTimeline = () => {
      if (rafId === null) rafId = requestAnimationFrame(updateTimeline);
    };

    updateTimeline();
    window.addEventListener("scroll", scheduleTimeline, { passive: true });
    window.addEventListener("resize", scheduleTimeline);
  }

  /* Staggered scroll reveal (JS-only so all content stays visible if JS fails) */
  if (!reducedMotion && "IntersectionObserver" in window) {
    const groups = [
      document.querySelectorAll("#about .about-grid > *, #projects .section-head, #experience h2, #skills .section-head, #education h2"),
      document.querySelectorAll(".project-card"),
      document.querySelectorAll(".timeline-row"),
      document.querySelectorAll(".skill-group-panel"),
      document.querySelectorAll(".edu-card"),
    ];

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    groups.forEach((nodeList) => {
      nodeList.forEach((el, idx) => {
        el.classList.add("reveal");
        el.style.setProperty("--stagger", `${Math.min(idx, 5) * 55}ms`);
        observer.observe(el);
      });
    });

    /* Individual skill chips ripple in cleanly per group */
    const chipObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.querySelectorAll(".skill-chip").forEach((chip) => {
              chip.classList.add("is-visible");
            });
            chipObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    document.querySelectorAll(".skill-group-panel").forEach((panel) => {
      panel.querySelectorAll(".skill-chip").forEach((chip, idx) => {
        chip.classList.add("reveal");
        chip.style.setProperty("--stagger", `${Math.min(idx, 10) * 38}ms`);
      });
      chipObserver.observe(panel);
    });
  }
})();
