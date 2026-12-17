(() => {
  const fallback = [
    {id:18622,name:"Spring Boot Helper",description:"Assistência ao desenvolvimento Spring: navegação, inspeções e autocompletar para configurações e metadados.",url:"https://plugins.jetbrains.com/plugin/18622"},
    {id:22284,name:"Kafka Client",description:"Gerencie clusters e tópicos Kafka, publique e consuma mensagens e integre Schema Registry com JSON, Avro e Protobuf.",url:"https://plugins.jetbrains.com/plugin/22284"},
    {id:23999,name:"MongoDB",description:"Ferramentas para trabalhar com bancos MongoDB diretamente na IDE.",url:"https://plugins.jetbrains.com/plugin/23999"},
    {id:19360,name:"Redis Client",description:"Cliente Redis para IntelliJ com conexões Standalone, Sentinel, Cluster e SSH, além de navegação e operações em chaves.",url:"https://plugins.jetbrains.com/plugin/19360"},
    {id:23564,name:"Spring Initializr Helper",description:"Crie projetos Spring Boot e Spring Cloud a partir do assistente Spring Initializr diretamente na IDE.",url:"https://plugins.jetbrains.com/plugin/23564"},
    {id:19027,name:"Quarkus Assistant",description:"Adicione projetos Quarkus ao IntelliJ com o assistente de criação baseado no Quarkus Initializr.",url:"https://plugins.jetbrains.com/plugin/19027"},
    {id:23687,name:"Micronaut Launch",description:"Crie projetos Micronaut pela interface do IntelliJ, escolhendo linguagem, build tool, versão Java e recursos.",url:"https://plugins.jetbrains.com/plugin/23687"},
    {id:26970,name:"Vaden Starter",description:"Assistente para iniciar projetos com Vaden diretamente no IntelliJ IDEA.",url:"https://plugins.jetbrains.com/plugin/26970-vaden-starter"},
    {id:24568,name:"Camunda Starter",description:"Crie projetos Camunda por meio de um assistente visual, configurando linguagem, build e módulos.",url:"https://plugins.jetbrains.com/plugin/24568-camunda-starter"}
  ];

  const grid = document.getElementById("plugin-grid");
  if (!grid) return;

  const text = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = value ?? "";
    return node;
  };

  const safeUrl = (value, fallbackUrl) => {
    if (typeof value === "string" && value.startsWith("./assets/plugin-icons/")) return value;
    try {
      const url = new URL(value || fallbackUrl);
      return url.protocol === "https:" ? url.href : fallbackUrl;
    } catch {
      return fallbackUrl;
    }
  };

  function makeBadge(label, value, fallbackSrc, alt) {
    if (value !== null && value !== undefined && value !== "") {
      const badge = text("span", "plugin-badge-value", label + ": " + value);
      return badge;
    }
    const image = document.createElement("img");
    image.src = fallbackSrc;
    image.alt = alt;
    loading(image);
    return image;
  }

  function loading(image) { image.loading = "lazy"; }

  function plainDescription(value, fallback) {
    if (typeof value !== "string" || !value.trim()) return fallback;

    let plainText = value;
    // Marketplace descriptions may arrive as HTML or as HTML-escaped text.
    // Parse repeatedly so escaped tags such as &lt;p&gt; are also removed.
    for (let i = 0; i < 3; i += 1) {
      const parsed = new DOMParser().parseFromString(plainText, "text/html");
      const nextText = parsed.body.textContent || "";
      if (nextText === plainText) break;
      plainText = nextText;
    }

    // Defensive cleanup for any tag-like text left after entity decoding.
    plainText = plainText
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;|&#160;/gi, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!plainText) return fallback;

    const maxLength = 150;
    if (plainText.length <= maxLength) return plainText;

    const shortened = plainText.slice(0, maxLength - 1).replace(/\s+\S*$/, "").trim();
    return shortened + "…";
  }

  function render(plugins) {
    const fragment = document.createDocumentFragment();
    plugins.forEach((plugin) => {
      const id = Number(plugin.id);
      if (!Number.isInteger(id)) return;
      const fallbackItem = fallback.find((item) => item.id === id);
      const base = fallbackItem || { id, name: "Plugin", description: "", url: `https://plugins.jetbrains.com/plugin/${id}` };
      const name = plugin.name || base.name;
      const description = plainDescription(plugin.description, base.description);
      const url = safeUrl(plugin.url, base.url);
      const card = document.createElement("article");
      card.className = "plugin-card";

      const top = document.createElement("div");
      top.className = "plugin-card-top";
      const icon = document.createElement("img");
      icon.className = "plugin-icon-image";
      icon.src = safeUrl(plugin.icon, `https://plugins.jetbrains.com/api/icon?pluginId=${id}`);
      icon.alt = "";
      icon.loading = "lazy";
      icon.onerror = () => {
        const fallbackIcon = text("div", "plugin-icon-fallback", name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase());
        fallbackIcon.setAttribute("aria-hidden", "true");
        icon.replaceWith(fallbackIcon);
      };
      top.append(icon);

      const heading = document.createElement("div");
      heading.append(text("h3", "", name), text("div", "plugin-id", "JETBRAINS MARKETPLACE · " + id));
      top.append(heading);
      card.append(top, text("p", "plugin-description", description));

      const badges = document.createElement("div");
      badges.className = "plugin-badges";
      badges.setAttribute("aria-label", "Informações do plugin");
      badges.append(
        makeBadge("Versão", plugin.version, `https://img.shields.io/jetbrains/plugin/v/${id}?style=flat-square&label=vers%C3%A3o`, "Versão"),
        makeBadge("Downloads", plugin.downloads, `https://img.shields.io/jetbrains/plugin/d/${id}?style=flat-square&label=downloads`, "Downloads"),
        makeBadge("Avaliação", plugin.rating, `https://img.shields.io/jetbrains/plugin/r/rating/${id}?style=flat-square&label=avalia%C3%A7%C3%A3o`, "Avaliação")
      );
      card.append(badges);

      const link = document.createElement("a");
      link.className = "plugin-open";
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.append(document.createTextNode("Ver na JetBrains Marketplace ↗"));
      card.append(link);
      fragment.append(card);
    });
    grid.replaceChildren(fragment);
  }

  render(fallback);
  fetch("./data/plugins.json", { cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error("Marketplace data unavailable");
      return response.json();
    })
    .then((plugins) => {
      if (Array.isArray(plugins) && plugins.length) render(plugins);
    })
    .catch((error) => console.warn("Using static plugin fallback:", error));
})();
