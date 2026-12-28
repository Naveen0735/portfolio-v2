(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header scroll surface & mobile navigation */
  const header = document.getElementById("siteHeader");
  const menuToggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");

  if (header) {
    const updateHeader = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 28);
    };
    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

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

  /* Inline hero kinetic token */
  const inlinePrism = document.getElementById("inlinePrism");
  const heroSection = document.querySelector(".hero");
  if (inlinePrism && heroSection && !reducedMotion) {
    heroSection.addEventListener("pointermove", (event) => {
      const rect = inlinePrism.getBoundingClientRect();
      const dx = (event.clientX - (rect.left + rect.width / 2)) / window.innerWidth;
      const dy = (event.clientY - (rect.top + rect.height / 2)) / window.innerHeight;
      const rot = -6 + dx * 28;
      inlinePrism.style.transform = `translate(${dx * 8}px, ${dy * 6}px) rotate(${rot}deg)`;
    });
    heroSection.addEventListener("pointerleave", () => {
      inlinePrism.style.transform = "";
    });
  }

  /* Interactive discipline workbench */
  const disciplines = {
    cloud: {
      heading: "Virtualized infrastructure built reliably",
      description:
        "Hands-on training across Windows Server 2022, Linux, VMware vSphere, Hyper-V, AWS, networking, storage, and automation scripts.",
      focus: "VMware vSphere, Hyper-V, AWS, Active Directory, PowerShell",
      role: "Analyst Trainee, Cognizant Technology Solutions",
    },
    web: {
      heading: "Responsive interfaces written from scratch",
      description:
        "Clean semantic HTML, structured CSS layouts, and vanilla JavaScript DOM interactions built for fast loading across screen sizes.",
      focus: "HTML, CSS, JavaScript, React fundamentals, accessibility",
      role: "7 deployed web practice projects on Vercel and GitHub Pages",
    },
    ops: {
      heading: "Accurate operations and structured data",
      description:
        "Proven background handling high-volume email support, SLA accountability, Amazon catalog quality checks, and spreadsheet analysis.",
      focus: "Excel reporting, ticketing systems, data compliance, Python",
      role: "Concentrix and Teamware Solutions (Amazon LMAQ)",
    },
  };

  const segmentedTabs = Array.from(document.querySelectorAll(".segmented-tab"));
  const segmentedThumb = document.getElementById("disciplineThumb");
  const disciplinePanel = document.getElementById("disciplinePanel");
  const disciplineHeading = document.getElementById("disciplineHeading");
  const disciplineDescription = document.getElementById("disciplineDescription");
  const disciplineSpecs = document.getElementById("disciplineSpecs");
  const canvas = document.getElementById("disciplineCanvas");

  let activeDiscipline = "cloud";

  const renderSpecs = (focusText, roleText) => {
    if (!disciplineSpecs) return;
    disciplineSpecs.replaceChildren();

    const makePair = (label, value) => {
      const wrap = document.createElement("div");
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      wrap.append(dt, dd);
      return wrap;
    };

    disciplineSpecs.append(makePair("Focus", focusText), makePair("Context", roleText));
  };

  const positionThumb = () => {
    const activeTab = segmentedTabs.find((t) => t.getAttribute("aria-selected") === "true");
    if (!activeTab || !segmentedThumb) return;
    segmentedThumb.style.width = `${activeTab.offsetWidth}px`;
    segmentedThumb.style.transform = `translateX(${activeTab.offsetLeft - 3}px)`;
  };

  if (canvas && disciplinePanel) {
    const ctx = canvas.getContext("2d");
    const pointer = { x: 0.52, y: 0.48 };
    let cw = 960;
    let ch = 440;

    const resizeCanvas = () => {
      const wrap = canvas.parentElement;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = Math.max(280, rect.width);
      ch = Math.max(260, rect.height);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const cloudNodes = [
      { x: 0.2, y: 0.34, w: 62, h: 42 },
      { x: 0.2, y: 0.66, w: 62, h: 42 },
      { x: 0.5, y: 0.5, w: 86, h: 58 },
      { x: 0.8, y: 0.34, w: 62, h: 42 },
      { x: 0.8, y: 0.66, w: 62, h: 42 },
    ];
    const cloudEdges = [
      [0, 2],
      [1, 2],
      [2, 3],
      [2, 4],
      [0, 3],
      [1, 4],
    ];

    const drawCloudField = (time) => {
      const px = pointer.x * cw;
      const py = pointer.y * ch;
      const t = reducedMotion ? 0 : time * 0.001;

      const coords = cloudNodes.map((n, i) => ({
        x: n.x * cw,
        y: n.y * ch + Math.sin(t + i * 1.1) * 4,
        w: n.w,
        h: n.h,
      }));

      cloudEdges.forEach(([a, b], idx) => {
        const n1 = coords[a];
        const n2 = coords[b];
        const near = Math.hypot((n1.x + n2.x) / 2 - px, (n1.y + n2.y) / 2 - py) < 170;
        ctx.strokeStyle = near ? "#174ae6" : "rgba(14, 17, 16, 0.2)";
        ctx.lineWidth = near ? 2 : 1.15;
        ctx.beginPath();
        ctx.moveTo(n1.x, n1.y);
        ctx.lineTo(n2.x, n2.y);
        ctx.stroke();

        if (!reducedMotion) {
          const p = (t * 0.35 + idx * 0.19) % 1;
          ctx.fillStyle = near ? "#174ae6" : "rgba(14, 17, 16, 0.45)";
          ctx.beginPath();
          ctx.arc(n1.x + (n2.x - n1.x) * p, n1.y + (n2.y - n1.y) * p, near ? 3.5 : 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      coords.forEach((n, idx) => {
        const near = Math.hypot(n.x - px, n.y - py) < 115;
        ctx.fillStyle = idx === 2 ? "#0e1110" : "#ffffff";
        ctx.strokeStyle = near ? "#174ae6" : "rgba(14, 17, 16, 0.28)";
        ctx.lineWidth = near ? 2 : 1;
        ctx.fillRect(n.x - n.w / 2, n.y - n.h / 2, n.w, n.h);
        ctx.strokeRect(n.x - n.w / 2, n.y - n.h / 2, n.w, n.h);

        // Minimal rack bars inside each node
        ctx.fillStyle = idx === 2 ? "#6b93ff" : near ? "#174ae6" : "rgba(14, 17, 16, 0.3)";
        ctx.fillRect(n.x - n.w / 2 + 10, n.y - 6, n.w - 20, 4);
        ctx.fillStyle = idx === 2 ? "rgba(243, 244, 241, 0.35)" : "rgba(14, 17, 16, 0.14)";
        ctx.fillRect(n.x - n.w / 2 + 10, n.y + 4, n.w - 28, 4);
      });
    };

    const drawWebField = (time) => {
      const px = pointer.x * cw;
      const py = pointer.y * ch;
      const cols = 10;
      const rows = 5;
      const padX = cw * 0.08;
      const padY = ch * 0.14;
      const cellW = (cw - padX * 2) / cols;
      const cellH = (ch - padY * 2) / rows;

      ctx.strokeStyle = "rgba(14, 17, 16, 0.09)";
      ctx.lineWidth = 1;
      for (let i = 0; i <= cols; i++) {
        const x = padX + i * cellW;
        ctx.beginPath();
        ctx.moveTo(x, padY);
        ctx.lineTo(x, ch - padY);
        ctx.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        const y = padY + j * cellH;
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(cw - padX, y);
        ctx.stroke();
      }

      const drift = reducedMotion ? 0 : Math.sin(time * 0.0008) * 6;
      const cardX = padX + cellW * 1.1;
      const cardY = padY + cellH * 0.75 + drift * 0.4;
      const cardW = cellW * 4.1;
      const cardH = cellH * 3.3;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cardX, cardY, cardW, cardH);
      ctx.strokeStyle = "rgba(14, 17, 16, 0.24)";
      ctx.strokeRect(cardX, cardY, cardW, cardH);

      ctx.fillStyle = "#0e1110";
      ctx.fillRect(cardX + cellW * 0.35, cardY + cellH * 0.5, cardW * 0.62, 14);
      ctx.fillStyle = "rgba(74, 82, 78, 0.4)";
      ctx.fillRect(cardX + cellW * 0.35, cardY + cellH * 1.15, cardW * 0.7, 6);
      ctx.fillRect(cardX + cellW * 0.35, cardY + cellH * 1.48, cardW * 0.52, 6);
      ctx.fillStyle = "#174ae6";
      ctx.fillRect(cardX + cellW * 0.35, cardY + cellH * 2.15, cardW * 0.34, 24);

      ctx.strokeStyle = "#174ae6";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padX + cellW * 5.8, padY + cellH * 1.1 - drift * 0.3, cellW * 3, cellH * 2.5);

      ctx.strokeStyle = "rgba(23, 74, 230, 0.35)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, ch);
      ctx.moveTo(0, py);
      ctx.lineTo(cw, py);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#174ae6";
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawOpsField = (time) => {
      const px = pointer.x * cw;
      const py = pointer.y * ch;
      const bars = 12;
      const padX = cw * 0.1;
      const gap = (cw - padX * 2) / bars;
      const baseY = ch * 0.78;
      const t = reducedMotion ? 0 : time * 0.0014;

      ctx.strokeStyle = "rgba(14, 17, 16, 0.18)";
      ctx.beginPath();
      ctx.moveTo(padX, baseY);
      ctx.lineTo(cw - padX, baseY);
      ctx.stroke();

      for (let i = 0; i < bars; i++) {
        const x = padX + i * gap + gap * 0.2;
        const w = gap * 0.6;
        const h = (0.28 + Math.sin(i * 0.65 + t * 0.5) * 0.14 + (i % 3) * 0.1) * ch;
        const active = Math.abs(x + w / 2 - px) < gap * 1.25 && py < baseY + 20;
        ctx.fillStyle = active ? "#174ae6" : "#0e1110";
        ctx.fillRect(x, baseY - h, w, h);
      }

      // Target SLA hairline
      const targetY = ch * 0.32;
      ctx.strokeStyle = "#174ae6";
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(padX, targetY);
      ctx.lineTo(cw - padX, targetY);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    const drawFrame = (time) => {
      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = "#eff1ec";
      ctx.fillRect(0, 0, cw, ch);
      if (activeDiscipline === "cloud") drawCloudField(time);
      else if (activeDiscipline === "web") drawWebField(time);
      else drawOpsField(time);
    };

    const setDiscipline = (key) => {
      const data = disciplines[key];
      if (!data) return;
      activeDiscipline = key;
      segmentedTabs.forEach((tab) => {
        const selected = tab.dataset.discipline === key;
        tab.setAttribute("aria-selected", String(selected));
        if (selected) disciplinePanel.setAttribute("aria-labelledby", tab.id);
      });
      disciplineHeading.textContent = data.heading;
      disciplineDescription.textContent = data.description;
      renderSpecs(data.focus, data.role);
      positionThumb();
      drawFrame(performance.now());
    };

    segmentedTabs.forEach((tab) => {
      tab.addEventListener("click", () => setDiscipline(tab.dataset.discipline));
    });

    canvas.addEventListener("pointermove", (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      pointer.y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
      if (reducedMotion) drawFrame(0);
    });

    window.addEventListener("resize", () => {
      positionThumb();
      resizeCanvas();
      drawFrame(performance.now());
    });

    resizeCanvas();
    positionThumb();
    drawFrame(0);

    if (!reducedMotion) {
      const loop = (time) => {
        drawFrame(time);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  /* Project filters */
  const filterTabs = Array.from(document.querySelectorAll(".filter-tab"));
  const filterIndicator = document.getElementById("filterIndicator");
  const projectRows = Array.from(document.querySelectorAll(".project-row"));

  const positionFilterIndicator = () => {
    const active = filterTabs.find((t) => t.getAttribute("aria-selected") === "true");
    if (!active || !filterIndicator) return;
    filterIndicator.style.width = `${active.offsetWidth}px`;
    filterIndicator.style.transform = `translateX(${active.offsetLeft}px)`;
  };

  if (filterTabs.length > 0) {
    filterTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const category = tab.dataset.filter;
        filterTabs.forEach((item) => {
          item.setAttribute("aria-selected", String(item.dataset.filter === category));
        });

        let visibleIndex = 0;
        projectRows.forEach((row) => {
          const cats = (row.dataset.category || "").split(/\s+/);
          const show = category === "all" || cats.includes(category);
          row.hidden = !show;
          if (show) {
            row.classList.toggle("project-row-reverse", visibleIndex % 2 === 1);
            visibleIndex += 1;
          }
        });
        positionFilterIndicator();
      });
    });

    positionFilterIndicator();
    window.addEventListener("resize", positionFilterIndicator);
  }

  /* Project case-study dialog (uses textContent only to avoid XSS) */
  const projects = {
    "cloud-lab": {
      meta: "Infrastructure lab, VMware vSphere, Hyper-V and AWS",
      title: "Multi Cloud Infrastructure Lab",
      lead:
        "Hands-on enterprise infrastructure practice configuring virtualized environments, operating systems, core networking, and cloud service fundamentals.",
      image: "assets/cloud-lab.jpg",
      alt: "Architectural model of matte obsidian server blocks and aluminum fins linked by cobalt fiber paths",
      highlights: [
        "Configured virtual machines using VMware vSphere and Hyper-V for infrastructure administration exercises.",
        "Practiced Windows Server 2022, Linux, Active Directory, storage, and backup workflows.",
        "Explored AWS and Azure service fundamentals alongside Python and PowerShell scripting.",
      ],
      stack: "VMware vSphere, Hyper-V, Windows Server 2022, Linux, AWS, Azure, Networking, Active Directory, PowerShell, Python.",
      liveUrl: "",
      repoUrl: "https://github.com/Naveen0735",
    },
    "youtube-clone": {
      meta: "Web interface, HTML, CSS and JavaScript",
      title: "YouTube Static Clone",
      lead:
        "A static recreation of the YouTube landing page focusing on responsive multi-column grids, navigation bar alignment, and consistent video card proportions.",
      image: "assets/youtube-clone.jpg",
      alt: "Screenshot of YouTube Static Clone homepage grid with sidebar navigation and video thumbnails",
      highlights: [
        "Structured top search header, sidebar navigation rail, and responsive video thumbnail grid.",
        "Practiced modern CSS flexbox and grid layout techniques across desktop viewports.",
        "Optimized screenshot asset from 994 KB down to ~114 KB for faster loading.",
      ],
      stack: "HTML, CSS, JavaScript.",
      liveUrl: "https://youtube-clone-nine-liard.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
    },
    "rock-paper-scissors": {
      meta: "Browser game, JavaScript DOM manipulation",
      title: "Rock Paper Scissors Game",
      lead:
        "An interactive browser game allowing players to compete against the computer with live score tracking and instant visual round outcomes.",
      image: "assets/rock-paper-scissors.jpg",
      alt: "Screenshot of Rock Paper Scissors browser game showing move controls and live score counters",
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
      meta: "Front-end build, HTML and CSS",
      title: "Landing Page",
      lead:
        "A promotional landing page built to practice visual hierarchy, section rhythm, and introductory animation timing.",
      image: "assets/landing-page.jpg",
      alt: "Screenshot of Matta Naveen's Landing Page project",
      highlights: [
        "Focused on clean hero composition and balanced section layout.",
        "Explored scroll entrance sequencing and responsive spacing.",
      ],
      stack: "HTML, CSS, GSAP basics.",
      liveUrl: "https://landing-page-orcin-rho.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
    },
    calculator: {
      meta: "Web utility, HTML, CSS and JavaScript",
      title: "Calculator",
      lead:
        "A compact arithmetic calculator built in the browser for quick everyday calculations with straightforward keypad layout.",
      image: "assets/calculator.jpg",
      alt: "Screenshot of basic arithmetic calculator web app",
      highlights: [
        "Built interactive numeric and operator button controls with instant display updates.",
        "Practiced clean layout alignment and input handling in vanilla JavaScript.",
      ],
      stack: "HTML, CSS, JavaScript.",
      liveUrl: "https://calculator-pi-lilac.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
    },
    "temp-calculator": {
      meta: "Web utility, HTML, CSS and JavaScript",
      title: "Temperature Calculator",
      lead:
        "A simple unit conversion utility converting temperature readings between Celsius, Fahrenheit, and Kelvin.",
      image: "assets/temp-calculator.jpg",
      alt: "Screenshot of Temperature Calculator degrees converter web app",
      highlights: [
        "Implemented accurate temperature conversion formulas in JavaScript.",
        "Kept form controls minimal and easy to read on first load.",
      ],
      stack: "HTML, CSS, JavaScript.",
      liveUrl: "https://temperature-calculator-eight.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
    },
    "facebook-clone": {
      meta: "Interface practice, HTML and CSS",
      title: "Facebook Clone",
      lead:
        "A static clone of the Facebook login screen created to sharpen layout accuracy, form spacing, and color contrast fundamentals.",
      image: "assets/facebook-clone.jpg",
      alt: "Screenshot of Facebook login page clone interface",
      highlights: [
        "Recreated the two-column brand introduction and login form card layout.",
        "Focused on clean typography, button proportion, and alignment.",
      ],
      stack: "HTML, CSS.",
      liveUrl: "https://facebook-clone-main.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
    },
    "portfolio-v1": {
      meta: "Archive build, HTML and CSS",
      title: "Portfolio Page v1",
      lead:
        "An earlier version of Matta Naveen's personal portfolio site showcasing foundational front-end layouts and learning milestones.",
      image: "assets/portfolio-v1.jpg",
      alt: "Screenshot of earlier personal portfolio page design",
      highlights: [
        "Served as an early milestone practicing full-page section layout.",
        "Replaced by this structured rebuild with security headers, responsive layout, and server-side form validation.",
      ],
      stack: "HTML, CSS, GSAP.",
      liveUrl: "https://portfolio-drab-nine-86.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
    },
  };

  const dialog = document.getElementById("caseDialog");
  if (dialog) {
    const dialogClose = document.getElementById("dialogClose");
    const dialogMeta = document.getElementById("dialogMeta");
    const dialogTitle = document.getElementById("dialogTitle");
    const dialogLead = document.getElementById("dialogLead");
    const dialogImage = document.getElementById("dialogImage");
    const dialogHighlights = document.getElementById("dialogHighlights");
    const dialogStack = document.getElementById("dialogStack");
    const dialogLiveLink = document.getElementById("dialogLiveLink");
    const dialogRepoLink = document.getElementById("dialogRepoLink");

    const openProject = (id) => {
      const item = projects[id];
      if (!item) return;

      dialogMeta.textContent = item.meta;
      dialogTitle.textContent = item.title;
      dialogLead.textContent = item.lead;
      dialogImage.src = item.image;
      dialogImage.alt = item.alt;
      dialogStack.textContent = item.stack;
      dialogRepoLink.href = item.repoUrl;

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

      dialog.showModal();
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

    dialogClose.addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  /* Copy email action */
  const copyStatus = document.getElementById("copyStatus");
  document.querySelectorAll("[data-copy]").forEach((button) => {
    const original = button.textContent;
    button.addEventListener("click", async () => {
      const value = button.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        button.textContent = "Copied";
        if (copyStatus) copyStatus.textContent = "Email address copied to clipboard.";
      } catch {
        button.textContent = value;
        if (copyStatus) copyStatus.textContent = `Email address is ${value}.`;
      }
      window.setTimeout(() => {
        button.textContent = original;
      }, 1800);
    });
  });

  /* Contact form wired to hardened /api/contact endpoint */
  const contactForm = document.getElementById("contactForm");
  const formFeedback = document.getElementById("formFeedback");
  const submitBtn = document.getElementById("submitBtn");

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

      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, message, website }),
        });

        const data = await response.json().catch(() => ({}));

        if (response.ok) {
          formFeedback.textContent = data.message || "Message sent. Thank you for reaching out.";
          contactForm.reset();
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

  /* Subtle below-the-fold scroll reveal */
  const revealTargets = document.querySelectorAll(".project-row, .exp-item, .skill-group, .edu-item");
  if (!reducedMotion && "IntersectionObserver" in window && revealTargets.length > 0) {
    revealTargets.forEach((el) => el.classList.add("reveal"));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealTargets.forEach((el) => observer.observe(el));
  }
})();
