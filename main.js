(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header scroll surface & mobile navigation */
  const header = document.getElementById("siteHeader");
  const menuToggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");

  if (header) {
    const updateHeader = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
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

  /* Project filters */
  const filterTabs = Array.from(document.querySelectorAll(".filter-tab"));
  const filterIndicator = document.getElementById("filterIndicator");
  const filterItems = Array.from(document.querySelectorAll("[data-category]"));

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

        filterItems.forEach((el) => {
          const cats = (el.dataset.category || "").split(/\s+/);
          el.hidden = category !== "all" && !cats.includes(category);
        });
        positionFilterIndicator();
      });
    });

    positionFilterIndicator();
    window.addEventListener("resize", positionFilterIndicator);
  }

  /* Project details dialog (DOM textContent only, zero raw HTML sinks) */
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
      meta: "UI clone",
      title: "Facebook Clone",
      lead:
        "A static clone of the Facebook login screen created to sharpen layout accuracy, form spacing, and color contrast fundamentals.",
      image: "assets/facebook-clone.jpg",
      alt: "Screenshot of Facebook login page clone",
      highlights: [
        "Recreated the two-column brand introduction and login form card layout.",
        "Focused on clean typography, button proportion, and alignment.",
      ],
      stack: "HTML, CSS.",
      liveUrl: "https://facebook-clone-main.vercel.app/",
      repoUrl: "https://github.com/Naveen0735",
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

  /* Gentle scroll reveal */
  const revealTargets = document.querySelectorAll(".project-card, .timeline-row, .info-item");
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
      { threshold: 0.08 }
    );
    revealTargets.forEach((el) => observer.observe(el));
  }
})();
