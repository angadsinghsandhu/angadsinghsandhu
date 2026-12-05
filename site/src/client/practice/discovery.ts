const keys = ["q", "topic", "difficulty", "company"] as const;

export function initPracticeDiscovery(root: HTMLElement) {
  const form = root.querySelector<HTMLFormElement>("form");
  const status = root.querySelector<HTMLElement>("[data-filter-status]");
  const tree = root.querySelector<HTMLElement>("#practice-tree");
  const patterns = root.querySelector<HTMLElement>("[data-practice-patterns]");
  const groups = root.querySelector<HTMLElement>("[data-practice-groups]");
  const shortcuts = root.querySelector<HTMLElement>(
    "[data-practice-shortcuts]",
  );
  const clear = form?.querySelector<HTMLAnchorElement>("[data-clear-practice]");
  const switches = [
    ...root.querySelectorAll<HTMLAnchorElement>("[data-practice-switch]"),
  ];
  if (!form || !status || !tree || !patterns || !groups || !shortcuts || !clear)
    return;
  const controls = keys.map((key) =>
    form.querySelector<HTMLInputElement | HTMLSelectElement>(
      `[name="${key}"]`,
    )!,
  );
  const results = [
    ...root.querySelectorAll<HTMLElement>("[data-practice-result]"),
  ];
  const topicGroups = [
    ...root.querySelectorAll<HTMLElement>("[data-practice-group]"),
  ].map((group) => ({
    group,
    lessons: [...group.querySelectorAll<HTMLElement>("[data-lesson-id]")],
  }));

  function render() {
    const parameters = new URLSearchParams(window.location.search);
    const view = parameters.get("view") === "tree" ? "tree" : "patterns";
    root.dataset.view = view;
    tree!.hidden = view !== "tree";
    patterns!.hidden = view !== "patterns";
    for (const link of switches) {
      const next = new URL(window.location.href);
      next.searchParams.set("view", link.dataset.practiceSwitch!);
      next.hash = link.hash;
      link.href = next.href;
      link.setAttribute(
        "aria-current",
        String(view === link.dataset.practiceSwitch),
      );
    }
    const cleared = new URL(window.location.href);
    for (const key of keys) cleared.searchParams.delete(key);
    clear!.href = cleared.href;

    for (const control of controls)
      control.value = parameters.get(control.name) ?? "";
    const query = controls[0]?.value.trim().toLowerCase() ?? "";
    const topic = parameters.get("topic") || "";
    const difficulty = parameters.get("difficulty") || "";
    const company = parameters.get("company") || "";
    const matchesById = new Set<string>();
    for (const result of results) {
      const data = result.dataset;
      const matchesQuery = /^#?\d+$/u.test(query)
        ? Number(query.replace(/^#/u, "")) === Number(data.number)
        : (data.title ?? "").includes(query);
      const matches =
        matchesQuery &&
        (!topic || data.topics?.split(" ").includes(topic)) &&
        (!difficulty || data.difficulty === difficulty) &&
        (!company ||
          (company === "unknown"
            ? !data.companies
            : data.companies?.split(" ").includes(company)));
      result.hidden = !matches;
      if (matches && data.problemId) matchesById.add(data.problemId);
    }
    for (const { group, lessons } of topicGroups) {
      for (const lesson of lessons)
        lesson.hidden = !matchesById.has(lesson.dataset.lessonId!);
      group.hidden = lessons.every(({ hidden }) => hidden);
    }
    const count = matchesById.size;
    status!.textContent = count
      ? `${count} matching ${count === 1 ? "lesson" : "lessons"}`
      : "No lessons match these filters.";
  }

  function navigate(next: URL) {
    if (next.href !== window.location.href)
      window.history.pushState(null, "", next);
    render();
  }

  for (const link of [...switches, clear]) {
    link.addEventListener("click", (event) => {
      if (
        event.button ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      event.preventDefault();
      navigate(new URL(link.href));
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const next = new URL(window.location.href);
    for (const { name, value } of controls) {
      const filter = value.trim();
      if (filter) next.searchParams.set(name, filter);
      else next.searchParams.delete(name);
    }
    navigate(next);
  });
  window.addEventListener("popstate", render);
  render();
  groups.hidden = false;
  shortcuts.hidden = true;
  form.hidden = false;
}
