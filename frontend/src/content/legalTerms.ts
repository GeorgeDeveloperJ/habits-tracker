import type { Language } from '../i18n/messages.ts';

export interface LegalSection {
  id: string;
  number: string;
  title: string;
  paragraphs: readonly string[];
  bullets?: readonly string[];
}

export interface LegalDocument {
  eyebrow: string;
  titleLead: string;
  titleTail: string;
  subtitle: string;
  effectiveLabel: string;
  effectiveDate: string;
  versionLabel: string;
  version: string;
  summaryTitle: string;
  summaryPoints: readonly { label: string; value: string }[];
  tocTitle: string;
  sections: readonly LegalSection[];
  footerNote: string;
  repositoryLabel: string;
  licenseLabel: string;
}

export const LEGAL_EFFECTIVE_DATE_ISO = '2026-12-25';
export const LEGAL_TERMS_VERSION = '1.0';
export const LEGAL_REPO_URL = 'https://github.com/GeorgeDeveloperJ/habits-tracker';
export const LEGAL_LICENSE_URL = 'https://github.com/GeorgeDeveloperJ/habits-tracker/blob/main/docs/LICENSE';
export const LEGAL_ISSUES_URL = 'https://github.com/GeorgeDeveloperJ/habits-tracker/issues';
export const LEGAL_HOMEPAGE_URL = 'https://habits.krakenserv.dev';

export const legalTermsByLanguage: Record<Language, LegalDocument> = {
  en: {
    eyebrow: 'Legal Terms · Kraken Habits',
    titleLead: 'Terms &',
    titleTail: 'Conditions',
    subtitle:
      'Clear, plain-language legal terms governing your access to and use of Kraken Habits across web, desktop, and mobile clients.',
    effectiveLabel: 'Effective Date',
    effectiveDate: 'December 25, 2026',
    versionLabel: 'Version',
    version: `v${LEGAL_TERMS_VERSION}`,
    summaryTitle: 'Key Facts at a Glance',
    summaryPoints: [
      { label: 'Service', value: 'Kraken Habits (habits.krakenserv.dev)' },
      { label: 'Maintainer', value: 'George A. Santana' },
      { label: 'Source License', value: 'MIT License (Open Source)' },
      { label: 'Platforms', value: 'Web, Linux Desktop, Android' },
    ],
    tocTitle: 'Sections',
    sections: [
      {
        id: 'acceptance',
        number: '01',
        title: 'Acceptance of These Terms',
        paragraphs: [
          'By accessing, creating an account on, or using Kraken Habits (the "Service"), including the web application at habits.krakenserv.dev and official desktop or mobile builds, you agree to be bound by these Terms & Conditions ("Terms"). If you do not agree to these Terms, do not use the Service.',
          'You must be legally capable of entering into a binding agreement in your jurisdiction—or have the consent and supervision of a parent or legal guardian—to create an account and use the Service.',
        ],
      },
      {
        id: 'service-description',
        number: '02',
        title: 'Description of the Service',
        paragraphs: [
          'Kraken Habits is a personal 31-day habit planning and tracking tool organized around 8 Core Life Pillars (Learning, Physical Health, Nutrition, Mindfulness, Work / Focus, Finance, Organization, and Rest). It helps you define daily actions, lock tomorrow’s plan before closing a day, and inspect sprint completion telemetry.',
          'Kraken Habits is also published as open-source software. If you run a self-hosted instance or use a deployment operated by a third party, that operator is solely responsible for hosting, availability, and data handling on that instance.',
        ],
      },
      {
        id: 'accounts-security',
        number: '03',
        title: 'Accounts, Verification & Security',
        paragraphs: [
          'To use the hosted Service, you must register with a valid email address and password and complete email verification using a six-digit verification code. Password recovery uses single-use reset tokens sent to your registered email address.',
        ],
        bullets: [
          'Provide accurate registration information and keep your email address current so you can receive verification and recovery messages.',
          'Keep your password and session credentials confidential. You are responsible for activity that occurs under your account.',
          'Notify the maintainer promptly if you suspect unauthorized access to your account or a security vulnerability in the Service.',
        ],
      },
      {
        id: 'acceptable-use',
        number: '04',
        title: 'Acceptable Use',
        paragraphs: [
          'You agree to use Kraken Habits only for lawful personal productivity and habit tracking. You must not misuse the Service or interfere with other users’ experience.',
        ],
        bullets: [
          'Do not attempt to access, inspect, or modify another user’s account, cycles, daily logs, or planned actions.',
          'Do not bypass authentication, rate limits, verification flows, or security controls, or conduct automated scraping or denial-of-service attacks.',
          'Do not store or transmit unlawful, abusive, malicious, or infringing material through the Service.',
          'Do not impersonate another person or misrepresent your affiliation with Kraken Habits.',
        ],
      },
      {
        id: 'user-content-data',
        number: '05',
        title: 'Your Content, Data & Privacy',
        paragraphs: [
          'You retain ownership of all habit goals, descriptions, daily logs, and cycle records you enter into Kraken Habits ("User Content"). You grant us only the limited, non-exclusive permission necessary to store, process, back up, and display your User Content to operate and maintain the Service for you.',
          'Account data is isolated per user on the backend. Authentication emails (verification codes and password resets) are sent strictly to deliver account security functionality. Public web builds may collect aggregate, privacy-friendly usage analytics via Vercel Web Analytics; official native desktop and Android builds do not load Vercel Web Analytics.',
          'You can export your sprints and goals as CSV at any time from the Account page, and you remain responsible for backing up any personal records you consider critical. We may apply routine technical maintenance, such as expiring old authentication rate-limit buckets, verification challenges, or password reset tokens.',
        ],
      },
      {
        id: 'no-professional-advice',
        number: '06',
        title: 'No Medical, Financial, or Professional Advice',
        paragraphs: [
          'Although Kraken Habits includes life pillars such as Physical Health, Nutrition, Mindfulness, Finance, and Rest, the Service is a general self-tracking and planning utility only.',
          'Nothing in Kraken Habits—including default pillar descriptions, quick-pick goal suggestions, streaks, or completion metrics—constitutes medical, mental health, nutritional, fitness, legal, or financial advice. Always consult a qualified professional before making significant health, wellness, or financial decisions.',
        ],
      },
      {
        id: 'open-source-ip',
        number: '07',
        title: 'Open-Source License & Intellectual Property',
        paragraphs: [
          'The Kraken Habits source code is made available under the MIT License (Copyright © 2026 George A. Santana). Your rights to inspect, modify, and redistribute the source code are governed by the MIT License included in the repository.',
          'Except as permitted under the MIT License or applicable law, you may not use the Kraken Habits name, logo, or mascot in a way that suggests official endorsement of a modified or third-party service.',
        ],
      },
      {
        id: 'availability-termination',
        number: '08',
        title: 'Service Availability, Changes & Termination',
        paragraphs: [
          'Kraken Habits is provided on a best-effort basis without guaranteed uptime, uninterrupted availability, or permanent storage. Features, APIs, and client applications may be updated, paused, or discontinued at any time.',
          'We reserve the right to suspend or terminate accounts that violate these Terms, abuse authentication or API endpoints, or threaten the security or stability of the Service. You may stop using the Service or permanently delete your account, sprints, and goals at any time from the Account page.',
        ],
      },
      {
        id: 'disclaimers-liability',
        number: '09',
        title: 'Disclaimer of Warranties & Limitation of Liability',
        paragraphs: [
          'THE SERVICE IS PROVIDED "AS IS" AND "AS AVAILABLE", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, DATA ACCURACY, OR NON-INFRINGEMENT.',
          'TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, THE MAINTAINER AND CONTRIBUTORS SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF DATA, PROFITS, OR GOODWILL ARISING OUT OF OR RELATING TO YOUR USE OF, OR INABILITY TO USE, THE SERVICE.',
        ],
      },
      {
        id: 'changes-contact',
        number: '10',
        title: 'Changes to These Terms & Contact',
        paragraphs: [
          'We may revise these Terms from time to time to reflect operational, legal, or product changes. When we update these Terms, we will revise the Effective Date and version shown at the top of this page. Continued use of the Service after updated Terms take effect constitutes acceptance of the revised Terms.',
          'Questions, legal notices, account inquiries, or security reports regarding Kraken Habits can be submitted through the official project repository on GitHub (github.com/GeorgeDeveloperJ/habits-tracker/issues).',
        ],
      },
    ],
    footerNote:
      'These Terms apply to the official Kraken Habits service and clients. Source code remains governed by the MIT License.',
    repositoryLabel: 'Project Repository',
    licenseLabel: 'MIT License',
  },
  es: {
    eyebrow: 'Términos legales · Kraken Habits',
    titleLead: 'Términos y',
    titleTail: 'condiciones',
    subtitle:
      'Términos legales claros y directos que rigen el acceso y uso de Kraken Habits en sus versiones web, de escritorio y móvil.',
    effectiveLabel: 'Fecha de vigencia',
    effectiveDate: '25 de diciembre de 2026',
    versionLabel: 'Versión',
    version: `v${LEGAL_TERMS_VERSION}`,
    summaryTitle: 'Datos clave',
    summaryPoints: [
      { label: 'Servicio', value: 'Kraken Habits (habits.krakenserv.dev)' },
      { label: 'Responsable', value: 'George A. Santana' },
      { label: 'Licencia del código', value: 'Licencia MIT (Código abierto)' },
      { label: 'Plataformas', value: 'Web, Linux de escritorio, Android' },
    ],
    tocTitle: 'Secciones',
    sections: [
      {
        id: 'acceptance',
        number: '01',
        title: 'Aceptación de estos términos',
        paragraphs: [
          'Al acceder, crear una cuenta o utilizar Kraken Habits (el «Servicio»), incluida la aplicación web en habits.krakenserv.dev y las versiones oficiales de escritorio o móvil, aceptas quedar sujeto a estos Términos y Condiciones (los «Términos»). Si no estás de acuerdo con ellos, no utilices el Servicio.',
          'Debes tener capacidad legal para celebrar un acuerdo vinculante en tu jurisdicción —o contar con el consentimiento y la supervisión de tu madre, padre o tutor legal— para crear una cuenta y utilizar el Servicio.',
        ],
      },
      {
        id: 'service-description',
        number: '02',
        title: 'Descripción del servicio',
        paragraphs: [
          'Kraken Habits es una herramienta personal de planificación y seguimiento de hábitos en ciclos de 31 días organizados en 8 pilares (Aprendizaje, Salud física, Nutrición, Atención plena, Trabajo / concentración, Finanzas, Organización y Descanso). Te permite definir metas diarias, confirmar el plan de mañana antes de cerrar el día y consultar tus estadísticas del ciclo.',
          'Kraken Habits también se publica como software de código abierto. Si utilizas una instancia autoalojada o administrada por un tercero, ese operador es el único responsable del alojamiento, la disponibilidad y el tratamiento de datos en dicha instancia.',
        ],
      },
      {
        id: 'accounts-security',
        number: '03',
        title: 'Cuentas, verificación y seguridad',
        paragraphs: [
          'Para utilizar el Servicio alojado debes registrarte con una dirección de correo electrónico válida y una contraseña, y completar la verificación de correo mediante un código de seis dígitos. La recuperación de contraseña utiliza códigos de un solo uso enviados a tu correo registrado.',
        ],
        bullets: [
          'Proporciona información de registro precisa y mantén tu correo actualizado para recibir códigos de verificación y recuperación.',
          'Mantén en confidencialidad tu contraseña y tus credenciales de sesión. Eres responsable de toda actividad realizada bajo tu cuenta.',
          'Informa oportunamente al responsable si sospechas de un acceso no autorizado a tu cuenta o de una vulnerabilidad de seguridad en el Servicio.',
        ],
      },
      {
        id: 'acceptable-use',
        number: '04',
        title: 'Uso aceptable',
        paragraphs: [
          'Aceptas utilizar Kraken Habits únicamente para productividad personal y seguimiento lícito de hábitos. No debes hacer un uso indebido del Servicio ni interferir con la experiencia de otras personas.',
        ],
        bullets: [
          'No intentes acceder, inspeccionar ni modificar la cuenta, los ciclos, los registros diarios o las acciones planificadas de otro usuario.',
          'No eludas controles de autenticación, límites de solicitudes, flujos de verificación ni medidas de seguridad, ni realices extracción automatizada masiva o ataques de denegación de servicio.',
          'No almacenes ni transmitas contenido ilícito, abusivo, malicioso o que infrinja derechos de terceros a través del Servicio.',
          'No suplantes la identidad de otra persona ni tergiverses tu relación con Kraken Habits.',
        ],
      },
      {
        id: 'user-content-data',
        number: '05',
        title: 'Tu contenido, datos y privacidad',
        paragraphs: [
          'Conservas la titularidad de todas las metas, descripciones, registros diarios e historiales de ciclos que ingreses en Kraken Habits («Contenido del usuario»). Nos concedes únicamente el permiso limitado y no exclusivo necesario para almacenar, procesar, respaldar y mostrarte tu Contenido del usuario con el fin de operar y mantener el Servicio.',
          'Los datos de cada cuenta se mantienen aislados por usuario en el servidor. Los correos de autenticación (códigos de verificación y restablecimiento de contraseña) se envían exclusivamente para la seguridad de tu cuenta. Las versiones web públicas pueden recopilar métricas agregadas respetuosas con la privacidad mediante Vercel Web Analytics; las aplicaciones nativas oficiales de escritorio y Android no cargan Vercel Web Analytics.',
          'Puedes exportar tus ciclos y metas en formato CSV en cualquier momento desde la página de Cuenta, y sigues siendo responsable de conservar copias de respaldo de cualquier registro personal que consideres crítico. Podemos ejecutar mantenimiento técnico periódico, como eliminar registros expirados de límites de solicitudes, desafíos de verificación o códigos de restablecimiento.',
        ],
      },
      {
        id: 'no-professional-advice',
        number: '06',
        title: 'Sin asesoramiento médico, financiero ni profesional',
        paragraphs: [
          'Aunque Kraken Habits incluye pilares como Salud física, Nutrición, Atención plena, Finanzas y Descanso, el Servicio es exclusivamente una herramienta general de organización y seguimiento personal.',
          'Nada en Kraken Habits —incluidas las descripciones de los pilares, las sugerencias rápidas de metas, las rachas o los porcentajes de cumplimiento— constituye asesoramiento médico, psicológico, nutricional, deportivo, legal ni financiero. Consulta siempre a un profesional calificado antes de tomar decisiones importantes sobre tu salud, bienestar o finanzas.',
        ],
      },
      {
        id: 'open-source-ip',
        number: '07',
        title: 'Licencia de código abierto y propiedad intelectual',
        paragraphs: [
          'El código fuente de Kraken Habits se distribuye bajo la Licencia MIT (Copyright © 2026 George A. Santana). Tus derechos para inspeccionar, modificar y redistribuir el código fuente se rigen por la Licencia MIT incluida en el repositorio.',
          'Salvo en lo permitido por la Licencia MIT o la ley aplicable, no puedes utilizar el nombre, logotipo o mascota de Kraken Habits de forma que sugiera respaldo oficial para un servicio modificado o de terceros.',
        ],
      },
      {
        id: 'availability-termination',
        number: '08',
        title: 'Disponibilidad del servicio, cambios y terminación',
        paragraphs: [
          'Kraken Habits se ofrece bajo un esquema de mejor esfuerzo, sin garantías de tiempo de actividad continuo, disponibilidad ininterrumpida ni almacenamiento permanente. Las funciones, APIs y aplicaciones cliente pueden actualizarse, pausarse o descontinuarse en cualquier momento.',
          'Nos reservamos el derecho de suspender o cancelar cuentas que incumplan estos Términos, abusen de los endpoints de autenticación o de la API, o pongan en riesgo la seguridad o estabilidad del Servicio. Puedes dejar de usar el Servicio o eliminar permanentemente tu cuenta, ciclos y metas en cualquier momento desde la página de Cuenta.',
        ],
      },
      {
        id: 'disclaimers-liability',
        number: '09',
        title: 'Exclusión de garantías y limitación de responsabilidad',
        paragraphs: [
          'EL SERVICIO SE PROPORCIONA «TAL CUAL» Y «SEGÚN DISPONIBILIDAD», SIN GARANTÍAS DE NINGÚN TIPO, EXPRESAS O IMPLÍCITAS, INCLUIDAS ENTRE OTRAS LAS GARANTÍAS IMPLÍCITAS DE COMERCIABILIDAD, IDONEIDAD PARA UN PROPÓSITO PARTICULAR, EXACTITUD DE DATOS O NO INFRACCIÓN.',
          'EN LA MÁXIMA MEDIDA PERMITIDA POR LA LEY APLICABLE, EL RESPONSABLE Y LOS COLABORADORES NO SERÁN RESPONSABLES POR DAÑOS INDIRECTOS, INCIDENTALES, ESPECIALES, CONSECUENTES O PUNITIVOS, NI POR PÉRDIDA DE DATOS, BENEFICIOS O REPUTACIÓN DERIVADOS DEL USO O LA IMPOSIBILIDAD DE USAR EL SERVICIO.',
        ],
      },
      {
        id: 'changes-contact',
        number: '10',
        title: 'Cambios en estos términos y contacto',
        paragraphs: [
          'Podemos actualizar estos Términos periódicamente para reflejar cambios operativos, legales o del producto. Cuando lo hagamos, actualizaremos la Fecha de vigencia y la versión mostradas en la parte superior de esta página. El uso continuado del Servicio tras la entrada en vigor de los cambios implica la aceptación de los Términos actualizados.',
          'Las consultas, avisos legales, solicitudes sobre cuentas o reportes de seguridad relacionados con Kraken Habits pueden enviarse a través del repositorio oficial del proyecto en GitHub (github.com/GeorgeDeveloperJ/habits-tracker/issues).',
        ],
      },
    ],
    footerNote:
      'Estos Términos se aplican al servicio y clientes oficiales de Kraken Habits. El código fuente continúa rigiéndose por la Licencia MIT.',
    repositoryLabel: 'Repositorio del proyecto',
    licenseLabel: 'Licencia MIT',
  },
};
