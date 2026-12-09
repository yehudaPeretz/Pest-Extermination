const list = document.getElementById("lessons");
document.getElementById("empty").hidden = LESSONS.length > 0;

LESSONS.forEach((lesson, i) => {
  const add = (tag, parent, text = "") => {
    const e = document.createElement(tag);
    e.textContent = text;
    parent.append(e);
    return e;
  };
  const link = add("a", add("li", list));
  link.href = "lessons/" + encodeURIComponent(lesson.file);
  add("span", link, i + 1).className = "num";
  const body = add("span", link);
  add("strong", body, lesson.title);
  if (lesson.summary) add("span", body, lesson.summary);
});
