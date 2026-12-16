/**
 * anggota.js
 * Hanya jalan di anggota.html.
 * Bergantung pada: anggotaData, kepengurusanInti (data/anggota.js)
 */

document.addEventListener("DOMContentLoaded", () => {
  if (typeof anggotaData === "undefined") return;

  const state = {
    divisi: "semua"
  };

  const grid = document.getElementById("memberGrid");
  const emptyState = document.getElementById("memberEmptyState");
  const filterGroup = document.getElementById("divisionFilter");
  const divisionIntro = document.getElementById("divisionIntro");
  let filterSwapTimer = null;

  initFilterFromUrl(state, filterGroup);
  renderMemberGrid(state, grid, emptyState, divisionIntro);

  filterGroup?.addEventListener("click", (event) => {
    const chip = event.target.closest(".filter-chip");
    if (!chip || chip.dataset.filter === state.divisi) return;

    setActiveChip(filterGroup, chip);
    state.divisi = chip.dataset.filter;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReduced) {
      renderMemberGrid(state, grid, emptyState, divisionIntro);
      return;
    }

    window.clearTimeout(filterSwapTimer);
    grid?.classList.add("is-swapping");
    divisionIntro?.classList.add("is-swapping");

    filterSwapTimer = window.setTimeout(() => {
      renderMemberGrid(state, grid, emptyState, divisionIntro);
      window.requestAnimationFrame(() => {
        grid?.classList.remove("is-swapping");
        divisionIntro?.classList.remove("is-swapping");
      });
    }, 170);
  });

  initMemberDetailOverlay(grid);
  initClass12Archive();
});

/* -------------------------------------------------- */
/* Baca ?divisi=... dari URL (datang dari profil.html) */
/* -------------------------------------------------- */
function initFilterFromUrl(state, filterGroup) {
  const params = new URLSearchParams(window.location.search);
  const divisiParam = params.get("divisi");
  if (!divisiParam || !filterGroup) return;

  const matchingChip = filterGroup.querySelector(
    `[data-filter="${divisiParam}"]`
  );
  if (!matchingChip) return;

  state.divisi = divisiParam;
  setActiveChip(filterGroup, matchingChip);

  // Bawa user langsung ke bagian filter, biar nggak bingung kenapa grid berubah
  filterGroup.scrollIntoView({ behavior: "smooth", block: "center" });
}

function setActiveChip(filterGroup, activeChip) {
  filterGroup.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.classList.remove("is-active");
    chip.setAttribute("aria-pressed", "false");
  });
  activeChip.classList.add("is-active");
  activeChip.setAttribute("aria-pressed", "true");
}

function initMemberDetailOverlay(grid) {
  const overlay = document.getElementById("memberDetailOverlay");
  const closeButton = document.getElementById("memberDetailClose");
  if (!overlay || !grid) return;

  closeButton?.addEventListener("click", closeMemberDetail);

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeMemberDetail();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.hidden) closeMemberDetail();
  });

  grid.addEventListener("click", (event) => {
    const trigger = event.target.closest(".member-card-trigger");
    if (!trigger) return;

    const card = trigger.closest(".member-card");
    const member = anggotaData.find((item) => item.id === card?.dataset.id);
    if (member) openMemberDetail(member, trigger);
  });

  grid.addEventListener("keydown", (event) => {
    const trigger = event.target.closest(".member-card-trigger");
    if (!trigger || (event.key !== "Enter" && event.key !== " ")) return;

    event.preventDefault();
    trigger.click();
  });
}

function openMemberDetail(member, trigger) {
  const overlay = document.getElementById("memberDetailOverlay");
  const image = document.getElementById("memberDetailImage");
  const imageFrame = image?.closest(".member-detail-image-frame");
  const name = document.getElementById("memberDetailName");
  const role = document.getElementById("memberDetailRole");
  const badge = document.getElementById("memberDetailBadge");
  const badgeText = document.getElementById("memberDetailBadgeText");
  const memberClass = document.getElementById("memberDetailClass");
  const intro = document.getElementById("memberDetailIntro");
  const quote = document.getElementById("memberDetailQuote");
  if (!overlay || !image || !name || !role || !badge || !badgeText || !memberClass || !intro || !quote) return;

  image.hidden = false;
  imageFrame?.classList.remove("photo-unavailable");
  if (member.foto) image.src = member.foto;
  else {
    image.removeAttribute("src");
    imageFrame?.classList.add("photo-unavailable");
  }
  image.alt = `Foto ${member.nama}`;
  name.textContent = member.nama;
  role.textContent = member.jabatan || formatDivisiLabel(member.divisi);
  if (member.badge) {
    badgeText.textContent = member.badge;
    badge.hidden = false;
  } else {
    badge.hidden = true;
    badgeText.textContent = "";
  }
  memberClass.textContent = member.id.startsWith("pembina-")
    ? `Guru Mata Pelajaran: ${member.mataPelajaran || "Belum ada data"}`
    : `Kelas: ${member.kelas || "Belum ada data"}`;
  memberClass.hidden = false;
  intro.textContent = member.perkenalan || "Belum ada data";
  intro.hidden = false;
  quote.textContent = member.quote ? `“${member.quote}”` : "";
  quote.hidden = !member.quote;

  const webLink = document.getElementById("memberDetailWebLink");
  const webLinkText = document.getElementById("memberDetailWebLinkText");
  if (webLink && webLinkText) {
    const cleanUrl = (member.webUrl || "").trim();
    if (cleanUrl) {
      webLink.href = cleanUrl;
      webLinkText.textContent = member.webLabel || "Kunjungi Web";
      webLink.hidden = false;
    } else {
      webLink.removeAttribute("href");
      webLink.hidden = true;
    }
  }

  window.MemberPosterMotion?.open(overlay, trigger);
}

function closeMemberDetail() {
  const overlay = document.getElementById("memberDetailOverlay");
  window.MemberPosterMotion?.close(overlay);
}

/* -------------------------------------------------- */
/* Render grid anggota berdasarkan filter divisi        */
/* -------------------------------------------------- */
function renderMemberGrid(state, grid, emptyState, divisionIntro) {
  if (!grid) return;

  const activeMembers =
    typeof anggotaAktifData !== "undefined" ? anggotaAktifData : anggotaData;

  const filtered =
    state.divisi === "semua"
      ? activeMembers
      : activeMembers.filter((member) => member.divisi === state.divisi);

  updateDivisionIntro(state.divisi, divisionIntro, filtered.length);

  grid.setAttribute("aria-busy", "false");
  grid.innerHTML = "";

  if (filtered.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  filtered.forEach((member, index) => {
    const li = document.createElement("li");
    li.className = "member-card";
    li.dataset.divisi = member.divisi;
    li.dataset.id = member.id;
    li.setAttribute("data-reveal", "");
    li.setAttribute("data-reveal-delay", String(index % 4));

    li.innerHTML = `
      <div class="member-card-trigger" role="button" tabindex="0" aria-label="Lihat foto dan detail ${member.nama}">
        <div class="member-card-photo${member.foto ? "" : " photo-unavailable"}">
          ${member.foto ? `<img src="${member.foto}" alt="Foto ${member.nama}" loading="lazy">` : ""}
        </div>
        <h3 class="member-card-name">${member.nama}</h3>
        <p class="member-card-role">${
          member.jabatan ? member.jabatan : formatDivisiLabel(member.divisi)
        }</p>
        ${
          member.badge
            ? `<span class="member-card-badge"><i class="ph ph-code" aria-hidden="true"></i>${member.badge}</span>`
            : ""
        }
        ${
          member.quote
            ? `<p class="member-card-quote">&ldquo;${member.quote}&rdquo;</p>`
            : ""
        }
      </div>
    `;

    grid.appendChild(li);
  });

  // Kartu baru ditambahkan setelah main.js pasang observer-nya duluan,
  // jadi reveal animation perlu di-attach ulang khusus untuk kartu ini.
  attachRevealToNewCards(grid);
}

function updateDivisionIntro(divisi, intro, count = 0) {
  if (!intro) return;

  const divisions = {
    semua: {
      title: "Semua Divisi",
      description:
        "Kenali para anggota JURNALISTIK dari berbagai divisi yang bekerja bersama untuk membuat cerita dan informasi.",
      icon: "ph-users-three"
    },
    kreatif: {
      title: "Kreatif",
      description:
        "Mengembangkan ide dan konsep konten agar setiap karya JURNALISTIK terasa segar, relevan, dan bermakna.",
      icon: "ph-palette"
    },
    "desain-grafis": {
      title: "Desain Grafis",
      description:
        "Mengolah ide menjadi visual yang menarik dan komunikatif, mulai dari poster hingga identitas konten.",
      icon: "ph-paint-brush"
    },
    editing: {
      title: "Editing",
      description:
        "Menyusun dan menyempurnakan foto maupun video agar setiap dokumentasi siap dinikmati dan dibagikan.",
      icon: "ph-film-slate"
    },
    fotografi: {
      title: "Fotografi",
      description:
        "Mengabadikan momen dan cerita di lingkungan sekolah melalui sudut pandang fotografi.",
      icon: "ph-camera"
    },
    videografi: {
      title: "Videografi",
      description:
        "Merekam momen dan merangkainya menjadi cerita bergerak yang hidup dan berkesan.",
      icon: "ph-video-camera"
    },
    artikel: {
      title: "Artikel",
      description:
        "Merangkai informasi dan cerita sekolah menjadi tulisan yang jelas, menarik, dan mudah dipahami.",
      icon: "ph-newspaper"
    }
  };
  const content = divisions[divisi] || divisions.semua;
  const title = intro.querySelector("#divisionIntroTitle");
  const description = intro.querySelector("#divisionIntroDescription");
  const icon = intro.querySelector(".division-intro-icon i");
  const countBadge = intro.querySelector("#divisionCountBadge");

  if (title) title.textContent = content.title;
  if (description) description.textContent = content.description;
  if (icon) icon.className = `ph ${content.icon}`;
  if (countBadge) countBadge.textContent = `${count} Anggota`;
}

/* -------------------------------------------------- */
/* Reveal animation untuk kartu yang di-render belakangan */
/* -------------------------------------------------- */
function attachRevealToNewCards(grid) {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const cards = grid.querySelectorAll("[data-reveal]");

  if (prefersReducedMotion) {
    cards.forEach((card) => card.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const delay = entry.target.dataset.revealDelay || 0;
          setTimeout(() => {
            entry.target.classList.add("is-visible");
          }, delay * 100);
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );

  cards.forEach((card) => observer.observe(card));
}

/* -------------------------------------------------- */
/* Fallback label kalau jabatan kosong                 */
/* -------------------------------------------------- */
function formatDivisiLabel(divisiId) {
  const labels = {
    kreatif: "Kreatif",
    "desain-grafis": "Desain Grafis",
    editing: "Editing",
    fotografi: "Fotografi",
    videografi: "Videografi",
    artikel: "Artikel"
  };
  return labels[divisiId] || divisiId;
}

/* -------------------------------------------------- */
/* Toast halus untuk tombol link yang masih menyusul   */
/* -------------------------------------------------- */
let editorialToastTimer = null;

function showEditorialToast(message) {
  const toast = document.getElementById("editorialToast");
  if (!toast) return;

  toast.textContent = message;
  toast.hidden = false;

  window.requestAnimationFrame(() => {
    toast.classList.add("is-visible");
  });

  window.clearTimeout(editorialToastTimer);
  editorialToastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
    window.setTimeout(() => {
      if (!toast.classList.contains("is-visible")) {
        toast.hidden = true;
      }
    }, 260);
  }, 3000);
}

function configureWebButton(button, { label, url, pendingMessage }) {
  if (!button) return;

  const labelEl = button.querySelector(".web-btn-label");
  const statusEl = button.querySelector(".web-btn-status");
  const cleanUrl = (url || "").trim();

  if (labelEl && label) labelEl.textContent = label;

  if (cleanUrl) {
    button.href = cleanUrl;
    button.target = "_blank";
    button.rel = "noopener noreferrer";
    button.classList.remove("is-pending");
    button.removeAttribute("aria-disabled");
    if (statusEl) statusEl.hidden = true;
    button.onclick = null;
  } else {
    button.href = "#";
    button.removeAttribute("target");
    button.removeAttribute("rel");
    button.classList.add("is-pending");
    if (statusEl) statusEl.hidden = false;
    button.onclick = (event) => {
      event.preventDefault();
      showEditorialToast(
        pendingMessage || "Tautan web sedang disiapkan dan akan segera tersedia."
      );
    };
  }
}

function initMainWebButton() {
  const mainWebBtn = document.getElementById("anggotaWebBtn");
  if (!mainWebBtn) return;

  const config =
    typeof anggotaWebConfig !== "undefined"
      ? anggotaWebConfig
      : {
          label: "Kunjungi Web Terkait",
          url: "",
          pendingMessage: "Tautan web sedang disiapkan dan akan segera tersedia."
        };

  configureWebButton(mainWebBtn, config);
}

/* -------------------------------------------------- */
/* Arsip Angkatan Kelas XII (Editorial Ledger)         */
/* -------------------------------------------------- */
function initCohortArchive() {
  if (typeof arsipAngkatanData === "undefined" || !arsipAngkatanData.length) {
    return;
  }

  const tabsContainer = document.getElementById("archiveYearTabs");
  const periodTag = document.getElementById("archivePeriodTag");
  const boardTitle = document.getElementById("archiveBoardTitle");
  const boardDesc = document.getElementById("archiveBoardDesc");
  const statsContainer = document.getElementById("archiveStats");
  const cohortWebBtn = document.getElementById("archiveWebBtn");
  const filterContainer = document.getElementById("archiveDivisionFilter");
  const roster = document.getElementById("archiveRoster");
  const emptyEl = document.getElementById("archiveEmpty");

  if (!roster) return;

  const archiveState = {
    cohortId: arsipAngkatanData[0].id,
    divisi: "semua"
  };

  const getInitials = (name = "") =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");

  const renderYearTabs = () => {
    if (!tabsContainer) return;
    tabsContainer.innerHTML = "";

    arsipAngkatanData.forEach((cohort) => {
      const btn = document.createElement("button");
      const isActive = cohort.id === archiveState.cohortId;
      btn.type = "button";
      btn.className = `archive-year-tab${isActive ? " is-active" : ""}`;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(isActive));
      btn.textContent = cohort.label || `Angkatan ${cohort.tahun}`;

      btn.addEventListener("click", () => {
        if (archiveState.cohortId === cohort.id) return;
        archiveState.cohortId = cohort.id;
        archiveState.divisi = "semua";
        renderYearTabs();
        renderActiveCohort();
      });

      tabsContainer.appendChild(btn);
    });
  };

  const renderActiveCohort = () => {
    const cohort =
      arsipAngkatanData.find((item) => item.id === archiveState.cohortId) ||
      arsipAngkatanData[0];
    if (!cohort) return;

    const members = [...(cohort.anggota || [])].sort((a, b) =>
      a.nama.localeCompare(b.nama, "id")
    );
    const uniqueDivisions = [...new Set(members.map((m) => m.divisi).filter(Boolean))];
    const uniqueClasses = [...new Set(members.map((m) => m.kelas).filter(Boolean))];

    if (periodTag) periodTag.textContent = cohort.periode || `KELAS XII // ${cohort.tahun}`;
    if (boardTitle) boardTitle.textContent = cohort.judul || `Arsip Angkatan ${cohort.tahun}`;
    if (boardDesc) boardDesc.textContent = cohort.deskripsi || "";

    if (statsContainer) {
      statsContainer.innerHTML = `
        <div class="archive-stat-item">
          <span class="archive-stat-num">${String(members.length).padStart(2, "0")}</span>
          <span class="archive-stat-label">Anggota</span>
        </div>
        <div class="archive-stat-item">
          <span class="archive-stat-num">${String(uniqueDivisions.length).padStart(2, "0")}</span>
          <span class="archive-stat-label">Divisi</span>
        </div>
        <div class="archive-stat-item">
          <span class="archive-stat-num">${String(uniqueClasses.length).padStart(2, "0")}</span>
          <span class="archive-stat-label">Kelas XII</span>
        </div>
      `;
    }

    if (cohortWebBtn) {
      configureWebButton(cohortWebBtn, {
        label: cohort.webLabel || `Web Angkatan ${cohort.tahun}`,
        url: cohort.webUrl || "",
        pendingMessage: `Tautan ${cohort.webLabel || `Web Angkatan ${cohort.tahun}`} sedang disiapkan.`
      });
    }

    renderDivisionFilters(uniqueDivisions);
    renderRoster(members);
  };

  const renderDivisionFilters = (divisions) => {
    if (!filterContainer) return;
    filterContainer.innerHTML = "";

    const options = ["semua", ...divisions];
    options.forEach((divKey) => {
      const btn = document.createElement("button");
      const isActive = archiveState.divisi === divKey;
      btn.type = "button";
      btn.className = `archive-filter-pill${isActive ? " is-active" : ""}`;
      btn.setAttribute("aria-pressed", String(isActive));
      btn.textContent = divKey === "semua" ? "Semua" : formatDivisiLabel(divKey);

      btn.addEventListener("click", () => {
        if (archiveState.divisi === divKey) return;
        archiveState.divisi = divKey;
        const cohort = arsipAngkatanData.find((c) => c.id === archiveState.cohortId);
        const members = [...(cohort?.anggota || [])].sort((a, b) =>
          a.nama.localeCompare(b.nama, "id")
        );
        renderDivisionFilters(divisions);
        renderRoster(members);
      });

      filterContainer.appendChild(btn);
    });
  };

  const renderRoster = (members) => {
    const filtered =
      archiveState.divisi === "semua"
        ? members
        : members.filter((m) => m.divisi === archiveState.divisi);

    roster.innerHTML = "";

    if (!filtered.length) {
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;

    filtered.forEach((member, idx) => {
      const li = document.createElement("li");
      li.className = "archive-roster-item";

      const rowBtn = document.createElement("button");
      rowBtn.type = "button";
      rowBtn.className = "archive-row";
      rowBtn.setAttribute(
        "aria-label",
        `Lihat detail arsip ${member.nama}, ${member.kelas || "Kelas XII"}`
      );

      const indexEl = document.createElement("span");
      indexEl.className = "archive-row-index";
      indexEl.textContent = String(idx + 1).padStart(2, "0");

      const avatar = document.createElement("div");
      avatar.className = "archive-row-avatar";
      if (member.foto) {
        const img = document.createElement("img");
        img.src = member.foto;
        img.alt = "";
        img.loading = "lazy";
        img.addEventListener("error", () => {
          img.remove();
          avatar.classList.add("is-fallback");
          avatar.textContent = getInitials(member.nama);
        });
        avatar.appendChild(img);
      } else {
        avatar.classList.add("is-fallback");
        avatar.textContent = getInitials(member.nama);
      }

      const mainInfo = document.createElement("div");
      mainInfo.className = "archive-row-main";

      const nameEl = document.createElement("span");
      nameEl.className = "archive-row-name";
      nameEl.textContent = member.nama;
      mainInfo.appendChild(nameEl);

      const subTags = document.createElement("div");
      subTags.className = "archive-row-sub";

      const divLabel = document.createElement("span");
      divLabel.className = "archive-row-division";
      divLabel.textContent = formatDivisiLabel(member.divisi);
      subTags.appendChild(divLabel);

      if (member.jabatan) {
        const roleTag = document.createElement("span");
        roleTag.className = "archive-row-role";
        roleTag.textContent = member.jabatan;
        subTags.appendChild(roleTag);
      } else if (member.badge) {
        const badgeTag = document.createElement("span");
        badgeTag.className = "archive-row-role is-accent";
        badgeTag.textContent = member.badge;
        subTags.appendChild(badgeTag);
      }

      mainInfo.appendChild(subTags);

      const meta = document.createElement("div");
      meta.className = "archive-row-meta";

      const classPill = document.createElement("span");
      classPill.className = "archive-row-class";
      classPill.textContent = member.kelas || "XII";

      const arrowIcon = document.createElement("i");
      arrowIcon.className = "ph ph-arrow-up-right archive-row-arrow";
      arrowIcon.setAttribute("aria-hidden", "true");

      meta.append(classPill, arrowIcon);
      rowBtn.append(indexEl, avatar, mainInfo, meta);

      rowBtn.addEventListener("click", () => {
        openMemberDetail(member, rowBtn);
      });

      li.appendChild(rowBtn);
      roster.appendChild(li);
    });
  };

  renderYearTabs();
  renderActiveCohort();
}

function bindWebLinkButton(button, config) {
  if (!button) return;

  const labelEl = button.querySelector(".web-btn-label");
  const statusEl = button.querySelector(".web-btn-status");
  const cleanUrl = (config?.webUrl || "").trim();

  if (labelEl && config?.webLabel) labelEl.textContent = config.webLabel;

  if (cleanUrl) {
    button.href = cleanUrl;
    button.target = "_blank";
    button.rel = "noopener noreferrer";
    button.classList.remove("is-pending");
    if (statusEl) statusEl.hidden = true;
    button.onclick = null;
  } else {
    button.href = "#";
    button.removeAttribute("target");
    button.removeAttribute("rel");
    button.classList.add("is-pending");
    if (statusEl) statusEl.hidden = false;
    button.onclick = (event) => {
      event.preventDefault();
      showEditorialToast(
        config?.pendingMessage || "Link web arsip sedang disiapkan dan akan menyusul."
      );
    };
  }
}

function initClass12Archive() {
  const openBtn = document.getElementById("openArchiveBtn");
  const topWebBtn = document.getElementById("archiveWebLinkBtn");
  const overlayWebBtn = document.getElementById("archiveOverlayWebBtn");
  const countText = document.getElementById("archivePhotoCount");
  const overlay = document.getElementById("cohortArchiveOverlay");
  const closeBtn = document.getElementById("cohortArchiveClose");
  const titleEl = document.getElementById("cohortArchiveTitle");
  const descEl = document.getElementById("cohortArchiveDesc");
  const filterContainer = document.getElementById("archiveDivisionFilter");
  const grid = document.getElementById("archivePhotoGrid");
  const gridCount = document.getElementById("archiveGridCount");
  const emptyState = document.getElementById("archiveEmptyState");

  const archiveMembers =
    typeof anggotaArsip2026Data !== "undefined" ? anggotaArsip2026Data : [];
  const config =
    typeof arsipKelas12Config !== "undefined"
      ? arsipKelas12Config
      : {
          judul: "Arsip Foto Angkatan 2026",
          deskripsi: "Dokumentasi foto anggota kelas XII JURNALISTIK.",
          webLabel: "Web Angkatan 2026",
          webUrl: "",
          directWebLink: false,
          pendingMessage: "Link web arsip sedang disiapkan dan akan menyusul."
        };

  if (countText) countText.textContent = `${archiveMembers.length} Foto`;
  if (titleEl && config.judul) titleEl.textContent = config.judul;
  if (descEl) descEl.textContent = config.deskripsi || "";

  bindWebLinkButton(topWebBtn, config);
  bindWebLinkButton(overlayWebBtn, config);

  if (!openBtn || !overlay || !grid) return;

  let activeDivision = "semua";
  let lastTrigger = null;

  const openArchive = () => {
    const cleanUrl = (config.webUrl || "").trim();
    if (config.directWebLink && cleanUrl) {
      window.open(cleanUrl, "_blank", "noopener,noreferrer");
      return;
    }

    lastTrigger = openBtn;
    renderFilterChips();
    renderArchiveCards();
    overlay.hidden = false;
    document.documentElement.classList.add("is-archive-open");
    window.requestAnimationFrame(() => {
      overlay.classList.add("is-open");
      closeBtn?.focus({ preventScroll: true });
    });
  };

  const closeArchive = () => {
    if (overlay.hidden) return;
    overlay.classList.remove("is-open");

    const finish = () => {
      overlay.hidden = true;
      document.documentElement.classList.remove("is-archive-open");
      lastTrigger?.focus({ preventScroll: true });
    };

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      finish();
      return;
    }

    window.setTimeout(finish, 260);
  };

  const renderFilterChips = () => {
    if (!filterContainer) return;
    const divisions = [
      "semua",
      ...new Set(archiveMembers.map((member) => member.divisi).filter(Boolean))
    ];
    filterContainer.innerHTML = "";

    divisions.forEach((divKey) => {
      const chip = document.createElement("button");
      const isActive = divKey === activeDivision;
      chip.type = "button";
      chip.className = `filter-chip${isActive ? " is-active" : ""}`;
      chip.setAttribute("aria-pressed", String(isActive));
      chip.textContent = divKey === "semua" ? "Semua" : formatDivisiLabel(divKey);

      chip.addEventListener("click", () => {
        if (activeDivision === divKey) return;
        activeDivision = divKey;
        renderFilterChips();
        renderArchiveCards();
      });

      filterContainer.appendChild(chip);
    });
  };

  const renderArchiveCards = () => {
    const filtered =
      activeDivision === "semua"
        ? archiveMembers
        : archiveMembers.filter((member) => member.divisi === activeDivision);

    if (gridCount) gridCount.textContent = `${filtered.length} Foto`;
    grid.innerHTML = "";

    if (!filtered.length) {
      if (emptyState) emptyState.hidden = false;
      return;
    }

    if (emptyState) emptyState.hidden = true;

    filtered.forEach((member) => {
      const li = document.createElement("li");
      li.className = "member-card archive-member-card";
      li.dataset.id = member.id;
      li.dataset.divisi = member.divisi;

      li.innerHTML = `
        <div class="member-card-trigger" role="button" tabindex="0" aria-label="Lihat foto arsip ${member.nama}">
          <div class="member-card-photo${member.foto ? "" : " photo-unavailable"}">
            ${member.foto ? `<img src="${member.foto}" alt="Foto ${member.nama}" loading="lazy">` : ""}
          </div>
          <span class="archive-card-class">${member.kelas || "XII"}</span>
          <h3 class="member-card-name">${member.nama}</h3>
          <p class="member-card-role">${
            member.jabatan ? member.jabatan : formatDivisiLabel(member.divisi)
          }</p>
          ${
            member.badge
              ? `<span class="member-card-badge"><i class="ph ph-code" aria-hidden="true"></i>${member.badge}</span>`
              : ""
          }
        </div>
      `;

      grid.appendChild(li);
    });
  };

  openBtn.addEventListener("click", openArchive);
  closeBtn?.addEventListener("click", closeArchive);

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeArchive();
  });

  grid.addEventListener("click", (event) => {
    const trigger = event.target.closest(".member-card-trigger");
    if (!trigger) return;
    const card = trigger.closest(".member-card");
    const member = archiveMembers.find((item) => item.id === card?.dataset.id);
    if (member) openMemberDetail(member, trigger);
  });

  grid.addEventListener("keydown", (event) => {
    const trigger = event.target.closest(".member-card-trigger");
    if (!trigger || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    trigger.click();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || overlay.hidden) return;
    const detailOverlay = document.getElementById("memberDetailOverlay");
    const detailIsBusy =
      detailOverlay &&
      (!detailOverlay.hidden ||
        detailOverlay.classList.contains("is-open") ||
        detailOverlay.classList.contains("is-closing"));
    if (!detailIsBusy) closeArchive();
  });
}