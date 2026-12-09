#!/usr/bin/env node
/**
 * Génère les CV PDF FR / EN / ES à partir de `cv.html`.
 *
 * Le HTML source reste `cv.html` (français, design et photo inclus).
 * Chaque langue ne remplace que les lignes de texte : la structure, les
 * styles, les liens et l'image sont communs.
 *
 * Sortie : public/cv/cv-marino-atohoun-{fr,en,es}.pdf
 *
 * Prérequis : Google Chrome ou Chromium (impression PDF).
 * Usage : node scripts/build-cv.mjs
 */

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(ROOT, 'cv.html')
const BUILD_DIR = join(ROOT, '.cv-build')
const OUTPUT_DIR = join(ROOT, 'public', 'cv')

const TITLES = {
  fr: 'Marino ATOHOUN - CV',
  en: 'Marino ATOHOUN - Resume',
  es: 'Marino ATOHOUN - CV',
}

const ALT = {
  fr: 'Photo de Marino ATOHOUN',
  en: 'Photo of Marino ATOHOUN',
  es: 'Foto de Marino ATOHOUN',
}

/** Lignes françaises de cv.html → lignes anglaises. */
const EN = {
  '<div class="title">AI Engineer &bull; Tech Lead &bull; Fondateur BlackBenAI</div>':
    '<div class="title">AI Engineer &bull; Tech Lead &bull; Founder of BlackBenAI</div>',
  '<span>&#9906; Cotonou, Bénin</span>': '<span>&#9906; Cotonou, Benin</span>',
  'Je conçois, architecte et dirige la construction de plateformes IA et SaaS de bout en bout : cadrage produit, architecture technique, développement full-stack, IA de production, DevOps et déploiement.':
    'I design, architect and lead the end-to-end construction of AI and SaaS platforms: product framing, technical architecture, full-stack development, production AI, DevOps and deployment.',
  '<strong>AI Engineer</strong> et <strong>fondateur de BlackBenAI</strong>, je transforme des problèmes concrets en produits en production. J&rsquo;ai lancé et mené <strong>9 plateformes</strong> dans l&rsquo;open data, l&rsquo;agritech, l&rsquo;edtech, le commerce social, les laboratoires virtuels et les outils pour agents IA, en assumant le rôle de <strong>lead technique et produit</strong> : cadrage, architecture, priorisation, développement, qualité, déploiement et coordination des contributeurs. J&rsquo;utilise l&rsquo;IA (OpenCode, Claude Code, Codex) pour accélérer l&rsquo;exécution et piloter plusieurs projets en parallèle.':
    '<strong>AI Engineer</strong> and <strong>founder of BlackBenAI</strong>, I turn concrete problems into production products. I have launched and led <strong>9 platforms</strong> in open data, agritech, edtech, social commerce, virtual labs and AI agent tools, taking on the role of <strong>technical and product lead</strong>: scoping, architecture, prioritization, development, quality, deployment and contributor coordination. I use AI (OpenCode, Claude Code, Codex) to accelerate execution and run several projects in parallel.',
  '<div class="section-header">Expérience</div>': '<div class="section-header">Experience</div>',
  '<span class="experience-role">IA Engineer &amp; AI Product Lead</span>':
    '<span class="experience-role">AI Engineer &amp; AI Product Lead</span>',
  '<span class="experience-period">2026 &mdash; Présent &bull; Remote</span>':
    '<span class="experience-period">2026 &mdash; Present &bull; Remote</span>',
  '<li>Conçu et construit le moteur IA de scoring et matching de talents &mdash; l&rsquo;intelligence centrale de la plateforme de recrutement internationale.</li>':
    '<li>Designed and built the AI scoring and talent-matching engine &mdash; the core intelligence of the international recruitment platform.</li>',
  '<li>Dirigé la stratégie produit IA : roadmap ML, arbitrage des priorités et alignement des décisions techniques avec les objectifs métier.</li>':
    '<li>Led the AI product strategy: ML roadmap, priority trade-offs and alignment of technical decisions with business objectives.</li>',
  '<li>Développé les modèles NLP (matching candidat-poste, parsing de CV, extraction de compétences), architecturé l&rsquo;infrastructure de données temps réel et animé les revues techniques.</li>':
    '<li>Developed NLP models (candidate-job matching, CV parsing, skill extraction), architected the real-time data infrastructure and led technical reviews.</li>',
  '<div class="experience-impact">Construit le cerveau IA d&rsquo;une plateforme de recrutement internationale.</div>':
    '<div class="experience-impact">Built the AI brain of an international recruitment platform.</div>',
  '<span class="experience-period">2025 &mdash; Présent &bull; Cotonou, Bénin</span>':
    '<span class="experience-period">2025 &mdash; Present &bull; Cotonou, Benin</span>',
  '<li>Fondé et dirigé BlackBenAI, startup béninoise d&rsquo;IA souveraine : <strong>12+ projets en production</strong>, avec la direction technique et produit de <strong>9 plateformes</strong> (AfriDataHub, Maths Labovirtuel, Digit Opportunity, Sikali, GreenMetrics, EduLab Africa, EduShare, Chimie LaboVirtuel, SaaS-UI).</li>':
    '<li>Founded and led BlackBenAI, a Beninese sovereign AI startup: <strong>12+ production projects</strong>, with technical and product leadership of <strong>9 platforms</strong> (AfriDataHub, Maths Labovirtuel, Digit Opportunity, Sikali, GreenMetrics, EduLab Africa, EduShare, Chimie LaboVirtuel, SaaS-UI).</li>',
  '<li>Piloté la roadmap, l&rsquo;architecture, les revues techniques, la qualité et les déploiements ; coordonné contributeurs, partenaires et parties prenantes.</li>':
    '<li>Led the roadmap, architecture, technical reviews, quality and deployments; coordinated contributors, partners and stakeholders.</li>',
  '<li>Architecturé et déployé l&rsquo;infrastructure complète (Docker, Nginx, PostgreSQL, Redis) sur 3 VPS gérant <strong>50+ conteneurs</strong>.</li>':
    '<li>Architected and deployed the full infrastructure (Docker, Nginx, PostgreSQL, Redis) across 3 VPSs running <strong>50+ containers</strong>.</li>',
  '<li>Construit des systèmes IA de production : LLM fine-tuning (LoRA/QLoRA), RAG (BM25), computer vision (YOLO), chatbots et agents autonomes.</li>':
    '<li>Built production AI systems: LLM fine-tuning (LoRA/QLoRA), RAG (BM25), computer vision (YOLO), chatbots and autonomous agents.</li>',
  '<div class="experience-impact">Direction technique et produit d&rsquo;un portefeuille de 9 plateformes IA et SaaS en production.</div>':
    '<div class="experience-impact">Technical and product leadership of a portfolio of 9 production AI and SaaS platforms.</div>',
  '<span class="experience-period">Avr 2024 &mdash; 2026 &bull; Bénin</span>':
    '<span class="experience-period">Apr 2024 &mdash; 2026 &bull; Benin</span>',
  '<li>Développé des algorithmes IA et pipelines de données multi-domaines (climat, santé, fintech).</li>':
    '<li>Developed AI algorithms and multi-domain data pipelines (climate, health, fintech).</li>',
  '<li>Construit des applications full-stack intégrant data science et interfaces web modernes.</li>':
    '<li>Built full-stack applications combining data science and modern web interfaces.</li>',
  '<li>Optimisé les bases de données pour le traitement et l&rsquo;analytique à grande échelle.</li>':
    '<li>Optimized databases for large-scale processing and analytics.</li>',
  '<span class="experience-role">Développeur Fullstack</span>':
    '<span class="experience-role">Fullstack Developer</span>',
  '<li>Livré des sites de production pour Tasly Togo (santé) et Julie Soap (manufacturing), de la consultation à la mise en ligne.</li>':
    '<li>Delivered production websites for Tasly Togo (healthcare) and Julie Soap (manufacturing), from consulting to go-live.</li>',
  '<li>Piloté les relations clients, les délais et la qualité des livrables en autonomie.</li>':
    '<li>Managed client relationships, deadlines and deliverable quality autonomously.</li>',
  '<span class="experience-role">Instructeur Python</span>':
    '<span class="experience-role">Python Instructor</span>',
  '<span class="experience-company"> &mdash; Programme Bénévole</span>':
    '<span class="experience-company"> &mdash; Volunteer Program</span>',
  '<span class="experience-period">2022 &mdash; 2023 &bull; Bénin</span>':
    '<span class="experience-period">2022 &mdash; 2023 &bull; Benin</span>',
  '<li>Initié <strong>100+ jeunes apprenants</strong> à la programmation via un programme communautaire gratuit.</li>':
    '<li>Introduced <strong>100+ young learners</strong> to programming through a free community program.</li>',
  '<li>Conçu le programme et le matériel pédagogique Python ; assuré un mentorat personnalisé.</li>':
    '<li>Designed the Python curriculum and teaching materials; provided personalized mentoring.</li>',
  '<h2>Compétences, formation <span>&amp; leadership</span></h2>':
    '<h2>Skills, education <span>&amp; leadership</span></h2>',
  '<div class="sub">Un profil hybride : exécution technique, direction produit et management de la delivery</div>':
    '<div class="sub">A hybrid profile: technical execution, product leadership and delivery management</div>',
  '<span class="badge">Profil 2026</span>': '<span class="badge">2026 Profile</span>',
  '<div class="section-header">Leadership &amp; Management</div>':
    '<div class="section-header">Leadership &amp; Management</div>',
  '<li><strong>Direction technique et produit</strong> de 9 plateformes, du cadrage au déploiement.</li>':
    '<li><strong>Technical and product leadership</strong> of 9 platforms, from scoping to deployment.</li>',
  '<li><strong>Priorisation de la roadmap</strong> et arbitrage entre impact métier, dette technique et délais.</li>':
    '<li><strong>Roadmap prioritization</strong> and trade-offs between business impact, technical debt and deadlines.</li>',
  '<li><strong>Architecture et revues techniques</strong> : standards de qualité, sécurité et maintenabilité.</li>':
    '<li><strong>Architecture and technical reviews</strong>: quality, security and maintainability standards.</li>',
  '<li><strong>Pilotage de la delivery</strong> : planning, déploiements, performance et fiabilité.</li>':
    '<li><strong>Delivery management</strong>: planning, deployments, performance and reliability.</li>',
  '<li><strong>Coordination</strong> des contributeurs, partenaires et parties prenantes.</li>':
    '<li><strong>Coordination</strong> of contributors, partners and stakeholders.</li>',
  '<div class="section-header">Gouvernance &amp; delivery</div>':
    '<div class="section-header">Governance &amp; delivery</div>',
  '<div class="gov-title">Pilotage produit</div>': '<div class="gov-title">Product management</div>',
  '<p>Roadmap, périmètre MVP et arbitrage entre impact métier, dette technique et délais ; alignement des parties prenantes.</p>':
    '<p>Roadmap, MVP scope and trade-offs between business impact, technical debt and deadlines; stakeholder alignment.</p>',
  '<div class="gov-title">Direction technique</div>': '<div class="gov-title">Technical leadership</div>',
  '<p>Architecture, choix de stack, revues de code, standards de qualité et de sécurité, mise en production des systèmes IA.</p>':
    '<p>Architecture, stack selection, code reviews, quality and security standards, and production rollout of AI systems.</p>',
  '<div class="gov-title">Management &amp; delivery</div>': '<div class="gov-title">Management &amp; delivery</div>',
  '<p>Coordination des contributeurs, planning, déploiements, fiabilité, documentation et montée en compétences.</p>':
    '<p>Contributor coordination, planning, deployments, reliability, documentation and skills development.</p>',
  '<div class="section-header">Formation</div>': '<div class="section-header">Education</div>',
  '<div class="education-detail">Abomey-Calavi, Bénin &bull; 2022 &mdash; 2023</div>':
    '<div class="education-detail">Abomey-Calavi, Benin &bull; 2022 &mdash; 2023</div>',
  '<div class="education-detail">Première année en Génie Logiciel, spécialisation Data Science. Programmation, développement web, machine learning et mathématiques appliquées.</div>':
    '<div class="education-detail">First year of Software Engineering, specializing in Data Science. Programming, web development, machine learning and applied mathematics.</div>',
  '<div class="education-school">Baccalauréat Scientifique &mdash; Série D</div>':
    '<div class="education-school">Scientific Baccalaureate &mdash; Series D</div>',
  '<div class="education-detail">CEG Davié &bull; Porto-Novo, Bénin &bull; 2023</div>':
    '<div class="education-detail">CEG Davié &bull; Porto-Novo, Benin &bull; 2023</div>',
  '<div class="education-detail">Mathématiques, Physique-Chimie, Sciences de la Vie et de la Terre.</div>':
    '<div class="education-detail">Mathematics, Physics-Chemistry, Life and Earth Sciences.</div>',
  '<div class="section-header">Compétences</div>': '<div class="section-header">Skills</div>',
  '<div class="skills-category-title">Langages</div>': '<div class="skills-category-title">Languages</div>',
  '<div class="skills-category-title">Produit &amp; Management</div>':
    '<div class="skills-category-title">Product &amp; Management</div>',
  '<span>System Architecture</span><span>Product Strategy</span><span>Tech Leadership</span><span>Roadmap &amp; Priorisation</span><span>Delivery Management</span><span>AI Product Design</span><span>Startup Building</span>':
    '<span>System Architecture</span><span>Product Strategy</span><span>Tech Leadership</span><span>Roadmap &amp; Prioritization</span><span>Delivery Management</span><span>AI Product Design</span><span>Startup Building</span>',
  '<div class="section-header">Langues</div>': '<div class="section-header">Languages</div>',
  '<span>Français (Natif)</span>': '<span>French (Native)</span>',
  '<span>Anglais (Professionnel)</span>': '<span>English (Professional)</span>',
  '<span class="cert-title"><a href="https://www.linkedin.com/learning/certificates/233488829575153682e6aa8a6ee10741c11115aa2f034936f54af8e3d7c75aca" target="_blank">Scikit-learn pour le Machine Learning</a></span>':
    '<span class="cert-title"><a href="https://www.linkedin.com/learning/certificates/233488829575153682e6aa8a6ee10741c11115aa2f034936f54af8e3d7c75aca" target="_blank">Scikit-learn for Machine Learning</a></span>',
  '<span class="cert-title"><a href="https://openclassrooms.com/fr/course-certificates/2015564943" target="_blank">Initiation à l&rsquo;IA</a></span>':
    '<span class="cert-title"><a href="https://openclassrooms.com/fr/course-certificates/2015564943" target="_blank">Introduction to AI</a></span>',
  '<div class="section-header">Références</div>': '<div class="section-header">References</div>',
  '<a href="https://www.marinoatohoun.tech/">Portfolio &mdash; marinoatohoun.tech</a>':
    '<a href="https://www.marinoatohoun.tech/">Portfolio &mdash; marinoatohoun.tech</a>',
  '<div class="section-header">Loisirs</div>': '<div class="section-header">Hobbies</div>',
  '<span>Musique</span><span>Cinéma</span><span>Sport</span><span>Voyage</span>':
    '<span>Music</span><span>Cinema</span><span>Sport</span><span>Travel</span>',
  '<h2>Marino <span>ATOHOUN</span> &mdash; Projets &amp; réalisations</h2>':
    '<h2>Marino <span>ATOHOUN</span> &mdash; Projects &amp; achievements</h2>',
  '<div class="sub">9 plateformes conçues et menées de bout en bout &bull; Rôle de lead technique et produit sur chacune</div>':
    '<div class="sub">9 platforms designed and led end to end &bull; Technical and product lead role on each</div>',
  '<div class="stat"><div class="n">9</div><div class="l">plateformes menées de bout en bout</div></div>':
    '<div class="stat"><div class="n">9</div><div class="l">platforms led end to end</div></div>',
  '<div class="stat"><div class="n">160+</div><div class="l">datasets open data</div></div>':
    '<div class="stat"><div class="n">160+</div><div class="l">open data datasets</div></div>',
  '<div class="stat"><div class="n">50+</div><div class="l">outils éducatifs</div></div>':
    '<div class="stat"><div class="n">50+</div><div class="l">educational tools</div></div>',
  '<div class="stat"><div class="n">5 000+</div><div class="l">apprenants touchés</div></div>':
    '<div class="stat"><div class="n">5,000+</div><div class="l">learners reached</div></div>',
  '<strong>Mon rôle sur ces projets :</strong> cadrage du besoin, architecture technique, choix de la stack, développement full-stack, conception des systèmes IA, qualité, sécurité, déploiement et amélioration continue. En parallèle : priorisation produit, coordination des contributeurs et communication avec les parties prenantes.':
    '<strong>My role on these projects:</strong> needs scoping, technical architecture, stack selection, full-stack development, AI system design, quality, security, deployment and continuous improvement. In parallel: product prioritization, contributor coordination and stakeholder communication.',
  '<span class="project-role-badge">Lead tech &amp; produit</span>':
    '<span class="project-role-badge">Tech &amp; product lead</span>',
  '<div class="project-desc">Plateforme open data pour <strong>54&nbsp;pays africains</strong> : 160+&nbsp;datasets, 16&nbsp;000+&nbsp;points de données, analyse IA et pipeline autonome.</div>':
    '<div class="project-desc">Open data platform for <strong>54&nbsp;African countries</strong>: 160+&nbsp;datasets, 16,000+&nbsp;data points, AI analysis and an autonomous pipeline.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> architecture data/IA, intégration de 10+ sources, pipeline Gemini/Groq, carte SVG, déploiement Docker.</div>':
    '<div class="project-scope"><strong>Scope:</strong> data/AI architecture, integration of 10+ sources, Gemini/Groq pipeline, SVG map, Docker deployment.</div>',
  '<div class="project-desc">Laboratoire de géométrie 2D/3D dans le navigateur : <strong>35&nbsp;outils</strong>, 10&nbsp;solides, tuteur IA Euclide et exports PDF/SVG/GeoGebra.</div>':
    '<div class="project-desc">2D/3D geometry lab in the browser: <strong>35&nbsp;tools</strong>, 10&nbsp;solids, Euclid AI tutor and PDF/SVG/GeoGebra exports.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> moteur géométrique temps réel, rendu 3D, tuteur IA, exports académiques, PWA.</div>':
    '<div class="project-scope"><strong>Scope:</strong> real-time geometry engine, 3D rendering, AI tutor, academic exports, PWA.</div>',
  '<div class="project-desc">Pilote d&rsquo;opportunités pour startups africaines : découverte, scoring, rédaction de candidatures et validation humaine.</div>':
    '<div class="project-desc">Opportunity copilot for African startups: discovery, scoring, application drafting and human validation.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> pipeline multi-sources, agents IA, RAG avec citations, workflow d&rsquo;approbation et piste d&rsquo;audit.</div>':
    '<div class="project-scope"><strong>Scope:</strong> multi-source pipeline, AI agents, RAG with citations, approval workflow and audit trail.</div>',
  '<div class="project-desc">Commerce social béninois : recommandations transformées en <strong>ventes traçables</strong>, commission 8&ndash;12 %, paiement sous 7 jours.</div>':
    '<div class="project-desc">Beninese social commerce: recommendations turned into <strong>traceable sales</strong>, 8&ndash;12% commission, payment within 7 days.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> marketplace, tracking d&rsquo;affiliation, calcul des commissions, Mobile Money, pilotage du pilote Cotonou.</div>':
    '<div class="project-scope"><strong>Scope:</strong> marketplace, affiliate tracking, commission calculation, Mobile Money, Cotonou pilot management.</div>',
  '<div class="project-desc">SaaS agricole : cultures, récoltes, dépenses et tableau de bord, avec <strong>rapports IA</strong> et conseiller agricole.</div>':
    '<div class="project-desc">Agricultural SaaS: crops, harvests, expenses and dashboard, with <strong>AI reports</strong> and a farming advisor.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> architecture SaaS, modèle de données agricole, dashboard, IA Groq, exports CSV, abonnements.</div>':
    '<div class="project-scope"><strong>Scope:</strong> SaaS architecture, agricultural data model, dashboard, Groq AI, CSV exports, subscriptions.</div>',
  '<div class="project-desc">Écosystème edtech : laboratoires virtuels, <strong>50+&nbsp;outils</strong>, mentors, forum, cours et opportunités pour 5&nbsp;000+&nbsp;apprenants.</div>':
    '<div class="project-desc">Edtech ecosystem: virtual labs, <strong>50+&nbsp;tools</strong>, mentors, forum, courses and opportunities for 5,000+&nbsp;learners.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> architecture edtech, tuteur IA, outils interactifs, communauté, gestion des mentors et des contenus.</div>':
    '<div class="project-scope"><strong>Scope:</strong> edtech architecture, AI tutor, interactive tools, community, mentor and content management.</div>',
  '<div class="project-desc">Plateforme de PDF éducatifs avec assistant <strong>RAG BM25</strong>, prévisualisation, recherche et réponses sourcées.</div>':
    '<div class="project-desc">Educational PDF platform with a <strong>RAG BM25</strong> assistant, preview, search and sourced answers.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> extraction PDF, chunking, moteur BM25, API, recherche, modération et expérience documentaire.</div>':
    '<div class="project-scope"><strong>Scope:</strong> PDF extraction, chunking, BM25 engine, API, search, moderation and document experience.</div>',
  '<div class="project-desc">Laboratoire de chimie virtuel : <strong>119&nbsp;substances</strong>, réactions simulées, assistant IA et tableau périodique interactif.</div>':
    '<div class="project-desc">Virtual chemistry lab: <strong>119&nbsp;substances</strong>, simulated reactions, AI assistant and interactive periodic table.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> simulation de réactions, rendu 3D, assistant IA, PWA multilingue, gestion de classes.</div>':
    '<div class="project-scope"><strong>Scope:</strong> reaction simulation, 3D rendering, AI assistant, multilingual PWA, class management.</div>',
  '<div class="project-desc">Design system éditable qui génère CSS/Tailwind/TS/JSON/Markdown et un <strong>prompt prêt pour les agents IA</strong>.</div>':
    '<div class="project-desc">Editable design system that generates CSS/Tailwind/TS/JSON/Markdown and an <strong>AI-agent-ready prompt</strong>.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> éditeur local-first, exports déterministes, MCP, architecture cloud, collaboration et agent de design.</div>':
    '<div class="project-scope"><strong>Scope:</strong> local-first editor, deterministic exports, MCP, cloud architecture, collaboration and design agent.</div>',
}

/** Lignes françaises de cv.html → lignes espagnoles. */
const ES = {
  '<div class="title">AI Engineer &bull; Tech Lead &bull; Fondateur BlackBenAI</div>':
    '<div class="title">AI Engineer &bull; Tech Lead &bull; Fundador de BlackBenAI</div>',
  '<span>&#9906; Cotonou, Bénin</span>': '<span>&#9906; Cotonú, Benín</span>',
  'Je conçois, architecte et dirige la construction de plateformes IA et SaaS de bout en bout : cadrage produit, architecture technique, développement full-stack, IA de production, DevOps et déploiement.':
    'Diseño, arquitecto y lidero la construcción de plataformas de IA y SaaS de principio a fin: definición de producto, arquitectura técnica, desarrollo full-stack, IA en producción, DevOps y despliegue.',
  '<strong>AI Engineer</strong> et <strong>fondateur de BlackBenAI</strong>, je transforme des problèmes concrets en produits en production. J&rsquo;ai lancé et mené <strong>9 plateformes</strong> dans l&rsquo;open data, l&rsquo;agritech, l&rsquo;edtech, le commerce social, les laboratoires virtuels et les outils pour agents IA, en assumant le rôle de <strong>lead technique et produit</strong> : cadrage, architecture, priorisation, développement, qualité, déploiement et coordination des contributeurs. J&rsquo;utilise l&rsquo;IA (OpenCode, Claude Code, Codex) pour accélérer l&rsquo;exécution et piloter plusieurs projets en parallèle.':
    '<strong>AI Engineer</strong> y <strong>fundador de BlackBenAI</strong>, transformo problemas concretos en productos en producción. He lanzado y liderado <strong>9 plataformas</strong> en open data, agritech, edtech, comercio social, laboratorios virtuales y herramientas para agentes de IA, asumiendo el rol de <strong>líder técnico y de producto</strong>: definición, arquitectura, priorización, desarrollo, calidad, despliegue y coordinación de colaboradores. Uso la IA (OpenCode, Claude Code, Codex) para acelerar la ejecución y gestionar varios proyectos en paralelo.',
  '<div class="section-header">Expérience</div>': '<div class="section-header">Experiencia</div>',
  '<span class="experience-role">IA Engineer &amp; AI Product Lead</span>':
    '<span class="experience-role">AI Engineer &amp; AI Product Lead</span>',
  '<span class="experience-period">2026 &mdash; Présent &bull; Remote</span>':
    '<span class="experience-period">2026 &mdash; Presente &bull; Remoto</span>',
  '<li>Conçu et construit le moteur IA de scoring et matching de talents &mdash; l&rsquo;intelligence centrale de la plateforme de recrutement internationale.</li>':
    '<li>Diseñé y construí el motor de IA de scoring y matching de talento &mdash; la inteligencia central de la plataforma de reclutamiento internacional.</li>',
  '<li>Dirigé la stratégie produit IA : roadmap ML, arbitrage des priorités et alignement des décisions techniques avec les objectifs métier.</li>':
    '<li>Lideré la estrategia de producto de IA: roadmap de ML, priorización y alineación de las decisiones técnicas con los objetivos de negocio.</li>',
  '<li>Développé les modèles NLP (matching candidat-poste, parsing de CV, extraction de compétences), architecturé l&rsquo;infrastructure de données temps réel et animé les revues techniques.</li>':
    '<li>Desarrollé modelos NLP (matching candidato-puesto, parsing de CV, extracción de competencias), arquitecté la infraestructura de datos en tiempo real y dirigí las revisiones técnicas.</li>',
  '<div class="experience-impact">Construit le cerveau IA d&rsquo;une plateforme de recrutement internationale.</div>':
    '<div class="experience-impact">Construí el cerebro de IA de una plataforma de reclutamiento internacional.</div>',
  '<span class="experience-role">Founder, CEO &amp; Tech Lead</span>':
    '<span class="experience-role">Fundador, CEO &amp; Tech Lead</span>',
  '<span class="experience-period">2025 &mdash; Présent &bull; Cotonou, Bénin</span>':
    '<span class="experience-period">2025 &mdash; Presente &bull; Cotonú, Benín</span>',
  '<li>Fondé et dirigé BlackBenAI, startup béninoise d&rsquo;IA souveraine : <strong>12+ projets en production</strong>, avec la direction technique et produit de <strong>9 plateformes</strong> (AfriDataHub, Maths Labovirtuel, Digit Opportunity, Sikali, GreenMetrics, EduLab Africa, EduShare, Chimie LaboVirtuel, SaaS-UI).</li>':
    '<li>Fundé y dirigí BlackBenAI, startup beninesa de IA soberana: <strong>12+ proyectos en producción</strong>, con la dirección técnica y de producto de <strong>9 plataformas</strong> (AfriDataHub, Maths Labovirtuel, Digit Opportunity, Sikali, GreenMetrics, EduLab Africa, EduShare, Chimie LaboVirtuel, SaaS-UI).</li>',
  '<li>Piloté la roadmap, l&rsquo;architecture, les revues techniques, la qualité et les déploiements ; coordonné contributeurs, partenaires et parties prenantes.</li>':
    '<li>Lideré el roadmap, la arquitectura, las revisiones técnicas, la calidad y los despliegues; coordiné colaboradores, socios y stakeholders.</li>',
  '<li>Architecturé et déployé l&rsquo;infrastructure complète (Docker, Nginx, PostgreSQL, Redis) sur 3 VPS gérant <strong>50+ conteneurs</strong>.</li>':
    '<li>Arquitecté y desplegué la infraestructura completa (Docker, Nginx, PostgreSQL, Redis) en 3 VPS con <strong>50+ contenedores</strong>.</li>',
  '<li>Construit des systèmes IA de production : LLM fine-tuning (LoRA/QLoRA), RAG (BM25), computer vision (YOLO), chatbots et agents autonomes.</li>':
    '<li>Construí sistemas de IA en producción: fine-tuning de LLM (LoRA/QLoRA), RAG (BM25), computer vision (YOLO), chatbots y agentes autónomos.</li>',
  '<div class="experience-impact">Direction technique et produit d&rsquo;un portefeuille de 9 plateformes IA et SaaS en production.</div>':
    '<div class="experience-impact">Dirección técnica y de producto de un portafolio de 9 plataformas de IA y SaaS en producción.</div>',
  '<span class="experience-role">Data Scientist &amp; Fullstack Developer</span>':
    '<span class="experience-role">Data Scientist &amp; Desarrollador Fullstack</span>',
  '<span class="experience-period">Avr 2024 &mdash; 2026 &bull; Bénin</span>':
    '<span class="experience-period">Abr 2024 &mdash; 2026 &bull; Benín</span>',
  '<li>Développé des algorithmes IA et pipelines de données multi-domaines (climat, santé, fintech).</li>':
    '<li>Desarrollé algoritmos de IA y pipelines de datos multidominio (clima, salud, fintech).</li>',
  '<li>Construit des applications full-stack intégrant data science et interfaces web modernes.</li>':
    '<li>Construí aplicaciones full-stack que integran ciencia de datos e interfaces web modernas.</li>',
  '<li>Optimisé les bases de données pour le traitement et l&rsquo;analytique à grande échelle.</li>':
    '<li>Optimicé las bases de datos para el procesamiento y la analítica a gran escala.</li>',
  '<span class="experience-role">Développeur Fullstack</span>':
    '<span class="experience-role">Desarrollador Fullstack</span>',
  '<li>Livré des sites de production pour Tasly Togo (santé) et Julie Soap (manufacturing), de la consultation à la mise en ligne.</li>':
    '<li>Entregué sitios en producción para Tasly Togo (salud) y Julie Soap (manufacturing), desde la consultoría hasta la puesta en línea.</li>',
  '<li>Piloté les relations clients, les délais et la qualité des livrables en autonomie.</li>':
    '<li>Gestioné las relaciones con clientes, los plazos y la calidad de las entregas de forma autónoma.</li>',
  '<span class="experience-role">Instructeur Python</span>':
    '<span class="experience-role">Instructor de Python</span>',
  '<span class="experience-company"> &mdash; Programme Bénévole</span>':
    '<span class="experience-company"> &mdash; Programa Voluntario</span>',
  '<span class="experience-period">2022 &mdash; 2023 &bull; Bénin</span>':
    '<span class="experience-period">2022 &mdash; 2023 &bull; Benín</span>',
  '<li>Initié <strong>100+ jeunes apprenants</strong> à la programmation via un programme communautaire gratuit.</li>':
    '<li>Inicié a <strong>100+ jóvenes aprendices</strong> en programación mediante un programa comunitario gratuito.</li>',
  '<li>Conçu le programme et le matériel pédagogique Python ; assuré un mentorat personnalisé.</li>':
    '<li>Diseñé el programa y el material pedagógico de Python; ofrecí mentoría personalizada.</li>',
  '<h2>Compétences, formation <span>&amp; leadership</span></h2>':
    '<h2>Competencias, formación <span>y liderazgo</span></h2>',
  '<div class="sub">Un profil hybride : exécution technique, direction produit et management de la delivery</div>':
    '<div class="sub">Un perfil híbrido: ejecución técnica, liderazgo de producto y gestión de la entrega</div>',
  '<span class="badge">Profil 2026</span>': '<span class="badge">Perfil 2026</span>',
  '<div class="section-header">Leadership &amp; Management</div>':
    '<div class="section-header">Liderazgo y gestión</div>',
  '<li><strong>Direction technique et produit</strong> de 9 plateformes, du cadrage au déploiement.</li>':
    '<li><strong>Dirección técnica y de producto</strong> de 9 plataformas, desde la definición hasta el despliegue.</li>',
  '<li><strong>Priorisation de la roadmap</strong> et arbitrage entre impact métier, dette technique et délais.</li>':
    '<li><strong>Priorización del roadmap</strong> y equilibrio entre impacto de negocio, deuda técnica y plazos.</li>',
  '<li><strong>Architecture et revues techniques</strong> : standards de qualité, sécurité et maintenabilité.</li>':
    '<li><strong>Arquitectura y revisiones técnicas</strong>: estándares de calidad, seguridad y mantenibilidad.</li>',
  '<li><strong>Pilotage de la delivery</strong> : planning, déploiements, performance et fiabilité.</li>':
    '<li><strong>Gestión de la entrega</strong>: planificación, despliegues, rendimiento y fiabilidad.</li>',
  '<li><strong>Coordination</strong> des contributeurs, partenaires et parties prenantes.</li>':
    '<li><strong>Coordinación</strong> de colaboradores, socios y stakeholders.</li>',
  '<div class="section-header">Gouvernance &amp; delivery</div>':
    '<div class="section-header">Gobernanza y entrega</div>',
  '<div class="gov-title">Pilotage produit</div>': '<div class="gov-title">Gestión de producto</div>',
  '<p>Roadmap, périmètre MVP et arbitrage entre impact métier, dette technique et délais ; alignement des parties prenantes.</p>':
    '<p>Roadmap, alcance del MVP y equilibrio entre impacto de negocio, deuda técnica y plazos; alineación de stakeholders.</p>',
  '<div class="gov-title">Direction technique</div>': '<div class="gov-title">Dirección técnica</div>',
  '<p>Architecture, choix de stack, revues de code, standards de qualité et de sécurité, mise en production des systèmes IA.</p>':
    '<p>Arquitectura, elección de stack, revisiones de código, estándares de calidad y seguridad, y puesta en producción de sistemas de IA.</p>',
  '<div class="gov-title">Management &amp; delivery</div>': '<div class="gov-title">Management y entrega</div>',
  '<p>Coordination des contributeurs, planning, déploiements, fiabilité, documentation et montée en compétences.</p>':
    '<p>Coordinación de colaboradores, planificación, despliegues, fiabilidad, documentación y desarrollo de competencias.</p>',
  '<div class="section-header">Formation</div>': '<div class="section-header">Formación</div>',
  '<div class="education-detail">Abomey-Calavi, Bénin &bull; 2022 &mdash; 2023</div>':
    '<div class="education-detail">Abomey-Calavi, Benín &bull; 2022 &mdash; 2023</div>',
  '<div class="education-detail">Première année en Génie Logiciel, spécialisation Data Science. Programmation, développement web, machine learning et mathématiques appliquées.</div>':
    '<div class="education-detail">Primer año de Ingeniería de Software, especialización en Data Science. Programación, desarrollo web, machine learning y matemáticas aplicadas.</div>',
  '<div class="education-school">Baccalauréat Scientifique &mdash; Série D</div>':
    '<div class="education-school">Bachillerato Científico &mdash; Serie D</div>',
  '<div class="education-detail">CEG Davié &bull; Porto-Novo, Bénin &bull; 2023</div>':
    '<div class="education-detail">CEG Davié &bull; Porto-Novo, Benín &bull; 2023</div>',
  '<div class="education-detail">Mathématiques, Physique-Chimie, Sciences de la Vie et de la Terre.</div>':
    '<div class="education-detail">Matemáticas, Física-Química, Ciencias de la Vida y de la Tierra.</div>',
  '<div class="section-header">Compétences</div>': '<div class="section-header">Competencias</div>',
  '<div class="skills-category-title">Langages</div>': '<div class="skills-category-title">Lenguajes</div>',
  '<div class="skills-category-title">IA &amp; Data</div>': '<div class="skills-category-title">IA y datos</div>',
  '<div class="skills-category-title">Produit &amp; Management</div>':
    '<div class="skills-category-title">Producto y gestión</div>',
  '<span>System Architecture</span><span>Product Strategy</span><span>Tech Leadership</span><span>Roadmap &amp; Priorisation</span><span>Delivery Management</span><span>AI Product Design</span><span>Startup Building</span>':
    '<span>Arquitectura de sistemas</span><span>Estrategia de producto</span><span>Liderazgo técnico</span><span>Roadmap y priorización</span><span>Gestión de la entrega</span><span>Diseño de producto de IA</span><span>Creación de startups</span>',
  '<div class="section-header">Langues</div>': '<div class="section-header">Idiomas</div>',
  '<span>Français (Natif)</span>': '<span>Francés (Nativo)</span>',
  '<span>Anglais (Professionnel)</span>': '<span>Inglés (Profesional)</span>',
  '<span class="cert-title"><a href="https://www.linkedin.com/learning/certificates/233488829575153682e6aa8a6ee10741c11115aa2f034936f54af8e3d7c75aca" target="_blank">Scikit-learn pour le Machine Learning</a></span>':
    '<span class="cert-title"><a href="https://www.linkedin.com/learning/certificates/233488829575153682e6aa8a6ee10741c11115aa2f034936f54af8e3d7c75aca" target="_blank">Scikit-learn para Machine Learning</a></span>',
  '<span class="cert-title"><a href="https://openclassrooms.com/fr/course-certificates/2015564943" target="_blank">Initiation à l&rsquo;IA</a></span>':
    '<span class="cert-title"><a href="https://openclassrooms.com/fr/course-certificates/2015564943" target="_blank">Iniciación a la IA</a></span>',
  '<div class="section-header">Références</div>': '<div class="section-header">Referencias</div>',
  '<a href="https://www.marinoatohoun.tech/">Portfolio &mdash; marinoatohoun.tech</a>':
    '<a href="https://www.marinoatohoun.tech/">Portafolio &mdash; marinoatohoun.tech</a>',
  '<div class="section-header">Loisirs</div>': '<div class="section-header">Aficiones</div>',
  '<span>Musique</span><span>Cinéma</span><span>Sport</span><span>Voyage</span>':
    '<span>Música</span><span>Cine</span><span>Deporte</span><span>Viaje</span>',
  '<h2>Marino <span>ATOHOUN</span> &mdash; Projets &amp; réalisations</h2>':
    '<h2>Marino <span>ATOHOUN</span> &mdash; Proyectos y logros</h2>',
  '<div class="sub">9 plateformes conçues et menées de bout en bout &bull; Rôle de lead technique et produit sur chacune</div>':
    '<div class="sub">9 plataformas diseñadas y lideradas de principio a fin &bull; Rol de líder técnico y de producto en cada una</div>',
  '<div class="stat"><div class="n">9</div><div class="l">plateformes menées de bout en bout</div></div>':
    '<div class="stat"><div class="n">9</div><div class="l">plataformas lideradas</div></div>',
  '<div class="stat"><div class="n">160+</div><div class="l">datasets open data</div></div>':
    '<div class="stat"><div class="n">160+</div><div class="l">datasets de open data</div></div>',
  '<div class="stat"><div class="n">50+</div><div class="l">outils éducatifs</div></div>':
    '<div class="stat"><div class="n">50+</div><div class="l">herramientas educativas</div></div>',
  '<div class="stat"><div class="n">5 000+</div><div class="l">apprenants touchés</div></div>':
    '<div class="stat"><div class="n">5&nbsp;000+</div><div class="l">aprendices impactados</div></div>',
  '<strong>Mon rôle sur ces projets :</strong> cadrage du besoin, architecture technique, choix de la stack, développement full-stack, conception des systèmes IA, qualité, sécurité, déploiement et amélioration continue. En parallèle : priorisation produit, coordination des contributeurs et communication avec les parties prenantes.':
    '<strong>Mi rol en estos proyectos:</strong> definición de necesidades, arquitectura técnica, elección del stack, desarrollo full-stack, diseño de sistemas de IA, calidad, seguridad, despliegue y mejora continua. En paralelo: priorización de producto, coordinación de colaboradores y comunicación con stakeholders.',
  '<span class="project-role-badge">Lead tech &amp; produit</span>':
    '<span class="project-role-badge">Líder técnico y de producto</span>',
  '<div class="project-desc">Plateforme open data pour <strong>54&nbsp;pays africains</strong> : 160+&nbsp;datasets, 16&nbsp;000+&nbsp;points de données, analyse IA et pipeline autonome.</div>':
    '<div class="project-desc">Plataforma de open data para <strong>54&nbsp;países africanos</strong>: 160+&nbsp;datasets, 16&nbsp;000+&nbsp;puntos de datos, análisis de IA y pipeline autónomo.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> architecture data/IA, intégration de 10+ sources, pipeline Gemini/Groq, carte SVG, déploiement Docker.</div>':
    '<div class="project-scope"><strong>Alcance:</strong> arquitectura de datos/IA, integración de 10+ fuentes, pipeline Gemini/Groq, mapa SVG, despliegue con Docker.</div>',
  '<div class="project-desc">Laboratoire de géométrie 2D/3D dans le navigateur : <strong>35&nbsp;outils</strong>, 10&nbsp;solides, tuteur IA Euclide et exports PDF/SVG/GeoGebra.</div>':
    '<div class="project-desc">Laboratorio de geometría 2D/3D en el navegador: <strong>35&nbsp;herramientas</strong>, 10&nbsp;sólidos, tutor de IA Euclides y exportaciones PDF/SVG/GeoGebra.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> moteur géométrique temps réel, rendu 3D, tuteur IA, exports académiques, PWA.</div>':
    '<div class="project-scope"><strong>Alcance:</strong> motor geométrico en tiempo real, renderizado 3D, tutor de IA, exportaciones académicas, PWA.</div>',
  '<div class="project-desc">Pilote d&rsquo;opportunités pour startups africaines : découverte, scoring, rédaction de candidatures et validation humaine.</div>':
    '<div class="project-desc">Copiloto de oportunidades para startups africanas: descubrimiento, scoring, redacción de candidaturas y validación humana.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> pipeline multi-sources, agents IA, RAG avec citations, workflow d&rsquo;approbation et piste d&rsquo;audit.</div>':
    '<div class="project-scope"><strong>Alcance:</strong> pipeline multifuente, agentes de IA, RAG con citas, flujo de aprobación y pista de auditoría.</div>',
  '<div class="project-desc">Commerce social béninois : recommandations transformées en <strong>ventes traçables</strong>, commission 8&ndash;12 %, paiement sous 7 jours.</div>':
    '<div class="project-desc">Comercio social beninés: recomendaciones convertidas en <strong>ventas trazables</strong>, comisión del 8&ndash;12 %, pago en 7 días.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> marketplace, tracking d&rsquo;affiliation, calcul des commissions, Mobile Money, pilotage du pilote Cotonou.</div>':
    '<div class="project-scope"><strong>Alcance:</strong> marketplace, seguimiento de afiliación, cálculo de comisiones, Mobile Money, gestión del piloto en Cotonú.</div>',
  '<div class="project-desc">SaaS agricole : cultures, récoltes, dépenses et tableau de bord, avec <strong>rapports IA</strong> et conseiller agricole.</div>':
    '<div class="project-desc">SaaS agrícola: cultivos, cosechas, gastos y panel de control, con <strong>informes de IA</strong> y asesor agrícola.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> architecture SaaS, modèle de données agricole, dashboard, IA Groq, exports CSV, abonnements.</div>':
    '<div class="project-scope"><strong>Alcance:</strong> arquitectura SaaS, modelo de datos agrícola, dashboard, IA Groq, exportaciones CSV, suscripciones.</div>',
  '<div class="project-desc">Écosystème edtech : laboratoires virtuels, <strong>50+&nbsp;outils</strong>, mentors, forum, cours et opportunités pour 5&nbsp;000+&nbsp;apprenants.</div>':
    '<div class="project-desc">Ecosistema edtech: laboratorios virtuales, <strong>50+&nbsp;herramientas</strong>, mentores, foro, cursos y oportunidades para 5&nbsp;000+&nbsp;aprendices.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> architecture edtech, tuteur IA, outils interactifs, communauté, gestion des mentors et des contenus.</div>':
    '<div class="project-scope"><strong>Alcance:</strong> arquitectura edtech, tutor de IA, herramientas interactivas, comunidad, gestión de mentores y contenidos.</div>',
  '<div class="project-desc">Plateforme de PDF éducatifs avec assistant <strong>RAG BM25</strong>, prévisualisation, recherche et réponses sourcées.</div>':
    '<div class="project-desc">Plataforma de PDF educativos con asistente <strong>RAG BM25</strong>, previsualización, búsqueda y respuestas con fuentes.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> extraction PDF, chunking, moteur BM25, API, recherche, modération et expérience documentaire.</div>':
    '<div class="project-scope"><strong>Alcance:</strong> extracción de PDF, chunking, motor BM25, API, búsqueda, moderación y experiencia documental.</div>',
  '<div class="project-desc">Laboratoire de chimie virtuel : <strong>119&nbsp;substances</strong>, réactions simulées, assistant IA et tableau périodique interactif.</div>':
    '<div class="project-desc">Laboratorio de química virtual: <strong>119&nbsp;sustancias</strong>, reacciones simuladas, asistente de IA y tabla periódica interactiva.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> simulation de réactions, rendu 3D, assistant IA, PWA multilingue, gestion de classes.</div>':
    '<div class="project-scope"><strong>Alcance:</strong> simulación de reacciones, renderizado 3D, asistente de IA, PWA multilingüe, gestión de clases.</div>',
  '<div class="project-desc">Design system éditable qui génère CSS/Tailwind/TS/JSON/Markdown et un <strong>prompt prêt pour les agents IA</strong>.</div>':
    '<div class="project-desc">Design system editable que genera CSS/Tailwind/TS/JSON/Markdown y un <strong>prompt listo para agentes de IA</strong>.</div>',
  '<div class="project-scope"><strong>Périmètre :</strong> éditeur local-first, exports déterministes, MCP, architecture cloud, collaboration et agent de design.</div>':
    '<div class="project-scope"><strong>Alcance:</strong> editor local-first, exportaciones deterministas, MCP, arquitectura cloud, colaboración y agente de diseño.</div>',
}

const TRANSLATIONS = { en: EN, es: ES }

/**
 * L'espagnol est plus long que le français et l'anglais : sans ajustement, le
 * contenu déborde sur deux pages imprimées supplémentaires. On réduit
 * l'ensemble de 10 % tout en agrandissant la page source pour que le rendu
 * final reste exactement en A4 (210 × 297 mm).
 */
const PRINT_STYLES = {
  es: `<style>
@media print {
  html[lang="es"] body { zoom: 0.9; }
  html[lang="es"] .page { width: 233.333mm; min-height: 330mm; padding: 13.333mm 16.667mm; box-shadow: none; }
  html[lang="es"] .page + .page { margin-top: 0; }
}
</style>`,
}

function chromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    'google-chrome',
    'google-chrome-stable',
    'chromium',
    'chromium-browser',
  ].filter(Boolean)
  for (const candidate of candidates) {
    try {
      execFileSync(candidate, ['--version'], { stdio: 'ignore' })
      return candidate
    } catch {
      // Essayer le candidat suivant.
    }
  }
  throw new Error('Google Chrome ou Chromium est requis pour générer les PDF.')
}

function translate(source, lang) {
  const map = TRANSLATIONS[lang]
  const bodyStart = source.indexOf('<body>')
  const bodyEnd = source.lastIndexOf('</body>')
  if (bodyStart === -1 || bodyEnd === -1) throw new Error('cv.html : balise <body> introuvable.')

  const before = source.slice(0, bodyStart + '<body>'.length)
  const body = source.slice(bodyStart + '<body>'.length, bodyEnd)
  const after = source.slice(bodyEnd)

  const lines = body.split('\n').map((line) => {
    const key = line.trim()
    const translated = map[key]
    if (!translated) return line
    const indent = line.slice(0, line.length - line.trimStart().length)
    return `${indent}${translated}`
  })

  const extraStyles = PRINT_STYLES[lang] || ''

  return `${before}\n${lines.join('\n')}${after}`
    .replace('<html lang="fr"', `<html lang="${lang}"`)
    .replace('<title>Marino ATOHOUN - CV</title>', `<title>${TITLES[lang]}</title>`)
    .replace('alt="Photo de Marino ATOHOUN"', `alt="${ALT[lang]}"`)
    .replace('</head>', `${extraStyles}</head>`)
}

function generate(chrome) {
  if (!existsSync(SOURCE)) throw new Error('cv.html introuvable.')
  mkdirSync(BUILD_DIR, { recursive: true })
  mkdirSync(OUTPUT_DIR, { recursive: true })

  const source = readFileSync(SOURCE, 'utf8')
  const generated = { fr: source, ...Object.fromEntries(Object.keys(TRANSLATIONS).map((lang) => [lang, translate(source, lang)])) }

  for (const [lang, html] of Object.entries(generated)) {
    const htmlPath = join(BUILD_DIR, `cv-marino-atohoun-${lang}.html`)
    const pdfPath = join(OUTPUT_DIR, `cv-marino-atohoun-${lang}.pdf`)
    writeFileSync(htmlPath, html)
    execFileSync(chrome, [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--no-pdf-header-footer',
      // Laisse le temps à la police Inter (Google Fonts) de se charger avant
      // l'impression : sinon Chrome génère un PDF avec une police de secours.
      '--virtual-time-budget=5000',
      `--print-to-pdf=${pdfPath}`,
      `file://${htmlPath}`,
    ], { stdio: 'ignore' })
    console.log(`✔ ${lang.toUpperCase()} → public/cv/cv-marino-atohoun-${lang}.pdf`)
  }

  rmSync(BUILD_DIR, { recursive: true, force: true })
}

generate(chromeBinary())
