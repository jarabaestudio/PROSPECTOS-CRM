import { ScoredProspect } from './scoring';

import { PackagesSettings } from './prospectsService';



export function determinePaquete(prospect: ScoredProspect, packagesSettings: PackagesSettings): keyof PackagesSettings {

    const tieneWeb = prospect.website && prospect.website.length > 0 && !prospect.website.includes('instagram.com') && !prospect.website.includes('facebook.com');


    if (prospect.score >= 80 && !tieneWeb) return 'businessPro';

    if (prospect.score >= 80 && tieneWeb) return 'elite';

    if (prospect.score >= 50 && !tieneWeb) return 'corporativo';

    if (prospect.score >= 50 && tieneWeb) return 'businessPro';

    return 'esencial';

}



export function parseWhatsAppTemplate(template: string, prospect: ScoredProspect, proposalUrl: string, whatsappNumber: string) {

    const nombre = prospect.name || "Cliente";

    const negocio = prospect.name || "tu negocio";


    let msg = `Hola ${nombre}, qué gusto saludarte. Soy Germán Jaraba. He terminado de procesar el Diagnóstico Estratégico para ${negocio}. He detectado 3 puntos críticos que están frenando tu crecimiento digital y he preparado una hoja de ruta para resolverlos.`;


    if (prospect.hasPrototype) {

        msg += ` Además, he diseñado un prototipo exclusivo de cómo se vería tu marca posicionada en el Top 1 de Google.`;

    }


    msg += ` Puedes descargar el informe oficial en PDF aquí: ${proposalUrl}



¿Te parece si agendamos una breve llamada para explicarte los hallazgos?`;



    const cleanNumber = prospect.phone ? prospect.phone.replace(/[^0-9]/g, '') : whatsappNumber.replace(/[^0-9]/g, '');

    const encodedMsg = encodeURIComponent(msg);

    const link = `https://wa.me/${cleanNumber}?text=${encodedMsg}`;


    return {

        text: msg,

        link: link

    };

}



export function generateProposalHtml(prospect: ScoredProspect, paqueteId: keyof PackagesSettings, referencia: string, whatsappNumber: string, packagesSettings: PackagesSettings) {

    const p = packagesSettings[paqueteId];

    const dateStr = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });


    const priorityInfo = prospect.tier === 'Tier A' ? { text: 'ALTA', class: 'badge-alta' } :

        prospect.tier === 'Tier B' ? { text: 'MEDIA', class: 'badge-warn' } :

            { text: 'BAJA', class: 'badge-danger' };



    const webStatus = prospect.website

        ? `<span class="badge badge-success">SÍ TIENE</span> <span style="font-size:8pt; margin-left:5px;">(${prospect.website})</span>`

        : `<span class="badge badge-danger">NO TIENE</span>`;



    const claimedStatus = prospect.claimed

        ? `<span class="badge badge-success">VERIFICADO</span>`

        : `<span class="badge badge-warn">SIN RECLAMAR</span>`;



    const isDental = prospect.name.toLowerCase().includes('odont') || prospect.name.toLowerCase().includes('dent');

    const isVet = prospect.name.toLowerCase().includes('vet') || prospect.name.toLowerCase().includes('mascota');

    const isMed = prospect.name.toLowerCase().includes('médic') || prospect.name.toLowerCase().includes('clinic');

    const rubro = isDental ? 'Odontología' : isVet ? 'Veterinaria' : isMed ? 'Salud / Médico' : 'Local / Servicios';



    const catServicios = isDental ? `

<tr><td>Consulta General</td><td>Evaluación y diagnóstico inicial</td></tr>

<tr><td>Limpieza Dental</td><td>Profilaxis profesional</td></tr>

<tr><td>Ortodoncia</td><td>Alineación y estética</td></tr>

<tr><td>Implantes</td><td>Rehabilitación oral</td></tr>

<tr><td>Estética Dental</td><td>Diseño de sonrisa</td></tr>` : isVet ? `

<tr><td>Consulta General</td><td>Revisión general de mascotas</td></tr>

<tr><td>Vacunación</td><td>Esquema completo y refuerzos</td></tr>

<tr><td>Peluquería</td><td>Baño y corte especializado</td></tr>

<tr><td>Emergencias</td><td>Atención prioritaria</td></tr>` : `

<tr><td>Servicio Principal 1</td><td>Consultoría/Atención general</td></tr>

<tr><td>Servicio Principal 2</td><td>Gestión especializada</td></tr>

<tr><td>Servicio Premium</td><td>Atención prioritaria y dedicada</td></tr>`;



    const problem = !prospect.website

        ? "Negocio invisible en búsquedas directas por falta de sitio web profesional."

        : "Web actual identificada, con brechas de optimización y embudo de conversión roto.";

    const opportunity = prospect.rating < 4

        ? "Captar clientes mejorando urgentemente la reputación local (Actual: " + prospect.rating + " ⭐)."

        : "Consolidar la autoridad actual para dominar el Top 3 local de forma absoluta.";



    const htmlContent = `<!DOCTYPE html>

<html lang="es">



<head>

<meta charset="UTF-8">

<meta name="viewport" content="width=device-width, initial-scale=1.0">

<title>Auditoría Digital - ${prospect.name}</title>

<link

href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700&family=Inter:wght@300;400;600&display=swap"

rel="stylesheet">

<style>

:root {

--primary: #FF5C35;

--dark: #1A1A1A;

--light: #F9F9F9;

--gray: #666;

--border: #EEE;

--success: #22c55e;

--danger: #ef4444;

--warn: #f59e0b

}



* {

margin: 0;

padding: 0;

box-sizing: border-box

}



body {

font-family: 'Inter', sans-serif;

background: #f0f0f0;

color: var(--dark);

line-height: 1.5;

-webkit-print-color-adjust: exact;

print-color-adjust: exact;

}



@page {

size: letter;

margin: 0;

}



.page {

width: 8.5in;

height: 11in;

padding: 0.75in 0.75in 1in 0.75in;

margin: 0 auto 10mm auto;

background: #fff;

box-shadow: 0 0 20px rgba(0, 0, 0, .05);

box-sizing: border-box;

page-break-after: always;

position: relative;

display: flex;

flex-direction: column;

overflow: hidden;

}



.page-content {

flex: 1;

}



@media print {

body {

background: none;

margin: 0;

padding: 0;

}

.page {

margin: 0 !important;

box-shadow: none !important;

}

}



h1,

h2,

h3,

h4 {

font-family: 'Outfit', sans-serif;

text-transform: uppercase;

letter-spacing: -.01em

}



.primary {

color: var(--primary)

}



.bold {

font-weight: 700

}



.mb-1 {

margin-bottom: 5mm

}



.mb-2 {

margin-bottom: 5mm

}



.mb-3 {

margin-bottom: 15mm

}



.cover {

display: flex;

flex-direction: column;

justify-content: space-between;

height: 100%;

}



.logo-box img {

width: 280px;

height: auto

}



.isotype-wm {

position: absolute;

top: 50%;

left: 50%;

transform: translate(-50%, -50%);

width: 180mm;

height: 180mm;

opacity: .04;

z-index: 0;

pointer-events: none

}



.isotype-wm img {

width: 100%;

height: 100%;

object-fit: contain

}



.accent-rect {

position: absolute;

top: 0;

right: 0;

width: 30mm;

height: 30mm;

background: var(--primary)

}



.cover-main h1 {

font-size: 40pt;

line-height: 1;

font-weight: 700;

margin-top: 35mm

}



.cover-main p {

font-size: 14pt;

color: var(--gray);

margin-top: 6mm;

letter-spacing: .1em;

text-transform: uppercase

}



.cover-footer {

display: flex;

justify-content: space-between;

align-items: flex-end;

padding-top: 10mm;

border-top: 1px solid var(--border)

}



.section-header {

display: flex;

justify-content: space-between;

align-items: baseline;

margin-bottom: 5mm;

border-bottom: 2px solid var(--dark);

padding-bottom: 2mm

}



.section-header h2 {

font-size: 16pt

}



.section-header span {

font-size: 10pt;

font-weight: 700;

color: var(--primary)

}



.badge {

display: inline-block;

padding: 2px 10px;

border-radius: 50px;

font-size: 9pt;

font-weight: 700;

text-transform: uppercase

}



.badge-danger {

background: #fef2f2;

color: var(--danger);

border: 1px solid #fecaca

}



.badge-success {

background: #f0fdf4;

color: var(--success);

border: 1px solid #bbf7d0

}



.badge-warn {

background: #fffbeb;

color: var(--warn);

border: 1px solid #fde68a

}



.badge-alta {

background: var(--primary);

color: #fff

}



table.data {

width: 100%;

border-collapse: collapse;

font-size: 10pt;

margin-bottom: 5mm

}



table.data th {

background: var(--dark);

color: #fff;

padding: 3mm;

text-align: left;

font-family: 'Outfit';

text-transform: uppercase;

font-size: 9pt;

letter-spacing: .05em

}



table.data td {

padding: 3mm;

border-bottom: 1px solid var(--border)

}



table.data tr:nth-child(even) td {

background: var(--light)

}



.highlight-box {

background: var(--light);

padding: 5mm;

border-radius: 4px;

border-left: 5px solid var(--primary);

margin-bottom: 5mm

}



.highlight-box h3 {

font-size: 11pt;

margin-bottom: 2mm

}



.grid-2 {

display: grid;

grid-template-columns: 1fr 1fr;

gap: 4mm

}



.card {

padding: 6mm;

border: 1px solid var(--border);

border-radius: 4px

}



.card h4 {

font-size: 10pt;

color: var(--primary);

margin-bottom: 2mm

}



.card p {

font-size: 9pt;

color: var(--gray)

}



.page-footer {

position: absolute;

bottom: 0.25in;

left: 0.75in;

right: 0.75in;

font-size: 7pt;

color: #999;

text-align: center;

border-top: 1px solid #eee;

padding-top: 3mm;

}



.color-swatch {

display: inline-block;

width: 15px;

height: 15px;

border-radius: 3px;

vertical-align: middle;

margin-right: 5px;

border: 1px solid #ddd

}



.checklist {

list-style: none;

font-size: 10pt

}



.checklist li {

padding: 3mm 0;

padding-left: 7mm;

position: relative;

border-bottom: 1px solid var(--border)

}



.checklist li::before {

content: '☐';

position: absolute;

left: 0;

color: var(--primary);

font-size: 12pt

}

</style>

</head>



<body>



<!-- PAGE 1: PORTADA -->

<div class="page">

<div class="accent-rect"></div>

<div class="isotype-wm"><img src="https://studiojaraba.com/img/logo%20Studio%20Jaraba%201%202026.svg" alt="">

</div>

<div class="cover">

<div class="logo-box"><img src="https://studiojaraba.com/img/logo%20Studio%20Jaraba%201%202026.svg"

alt="Studio Jaraba"></div>

<div class="cover-main">

<p>Auditoría de Presencia Digital</p>

<h1>DIAGNÓSTICO<br><span class="primary">ESTRATÉGICO</span></h1>

<div style="margin-top:10mm"><span class="badge ${priorityInfo.class}">PRIORIDAD: ${priorityInfo.text}</span></div>

</div>

<div class="cover-footer">

<div>

<div style="font-size:9pt;color:var(--primary);font-weight:700;margin-bottom:2mm">PREPARADO PARA:

</div>

<div style="font-size:18pt;font-weight:600;font-family:'Outfit'">${prospect.name}</div>

<div style="font-size:10pt;color:var(--gray);margin-top:2mm">Ref: ${referencia} · ${dateStr}</div>

</div>

<div style="text-align:right;font-size:10pt;line-height:1.4">

<span class="bold">STUDIO JARABA</span><br>+${whatsappNumber.replace(/[^0-9]/g, '')}<br>studiojaraba.com

</div>

</div>

</div>

</div>



<!-- PAGE 2: PERFIL Y REPUTACIÓN -->

<div class="page">

<div class="page-content">

<div class="section-header">

<h2>01. Perfil Legal y Operativo</h2><span>CONFIDENCIAL</span>

</div>

<table class="data">

<tr>

<th>Aspecto</th>

<th>Valor</th>

</tr>

<tr>

<td>Nombre Comercial</td>

<td><strong>${prospect.name}</strong></td>

</tr>

<tr>

<td>Rubro</td>

<td>${rubro}</td>

</tr>

<tr>

<td>Teléfono Principal</td>

<td>${prospect.phone || 'No registrado'}</td>

</tr>

<tr>

<td>Web Actual</td>

<td>${webStatus}</td>

</tr>

<tr>

<td>Paquete Recomendado</td>

<td><span class="badge badge-success">${p.name.toUpperCase()}</span></td>

</tr>

<tr>

<td>Prioridad</td>

<td><span class="badge ${priorityInfo.class}">${priorityInfo.text}</span></td>

</tr>

</table>



<div class="section-header" style="margin-top:10mm">

<h2>02. Auditoría de Reputación</h2><span>GOOGLE BUSINESS</span>

</div>

<div class="grid-2">

<div class="card">

<h4>Rating Google</h4>

<p style="font-size:18pt;font-family:'Outfit';font-weight:700;color:var(--dark)">${prospect.rating} ⭐</p>

</div>

<div class="card">

<h4>Total Reseñas</h4>

<p style="font-size:18pt;font-family:'Outfit';font-weight:700;color:var(--dark)">${prospect.reviewsCount}</p>

</div>

<div class="card">

<h4>Score de Impacto</h4>

<p style="font-size:18pt;font-family:'Outfit';font-weight:700;color:var(--primary)">${prospect.score}/100</p>

</div>

<div class="card">

<h4>Estado GMB</h4>

<p>${claimedStatus}</p>

</div>

</div>

<div class="highlight-box" style="margin-top:8mm">

<h3>Acción Recomendada</h3>

<p style="font-size:10pt">Optimizar perfil de Google Business con fotos profesionales, horarios actualizados y estrategia de reseñas, además de crear una web optimizada (${p.name}).</p>

</div>

</div>

<div class="page-footer">STUDIO JARABA © 2026 — CONFIDENCIAL</div>

</div>



<!-- PAGE 3: CONTENIDO Y SERVICIOS -->

<div class="page">

<div class="page-content">

<div class="section-header">

<h2>03. Diagnóstico de Negocio</h2><span>ANÁLISIS</span>

</div>

<div style="margin-bottom:8mm">

<h3 style="font-size:12pt;margin-bottom:5mm">Situación Detectada</h3>

<div class="grid-2">

<div class="card" style="border-left:4px solid var(--danger)">

<h4 style="color:var(--danger)">Problema</h4>

<p>${problem}</p>

</div>

<div class="card" style="border-left:4px solid var(--success)">

<h4 style="color:var(--success)">Oportunidad</h4>

<p>${opportunity}</p>

</div>

</div>

</div>



<h3 style="font-size:12pt;margin-bottom:5mm">Catálogo de Servicios Sugerido</h3>

<table class="data">

<tr>

<th>Servicio</th>

<th>Descripción</th>

</tr>

${catServicios}

</table>
</div>

<div class="page-footer">STUDIO JARABA © 2026 — CONFIDENCIAL</div>

</div>



<!-- PAGE 4: DIRECTRICES ESTRATÉGICAS -->

<div class="page">

<div class="page-content">

<div class="section-header">

<h2>04. Estrategia de Implementación</h2><span>PLAN DE ACCIÓN</span>

</div>



<h3 style="font-size:12pt;margin-bottom:5mm">Estructura Landing Propuesta</h3>

<table class="data mb-2">

<tr>

<th>#</th>

<th>Sección</th>

<th>Detalles</th>

</tr>

<tr><td>1</td><td>Hero Section</td><td>Headline + Subtítulo + CTA principal</td></tr>

<tr><td>2</td><td>Social Proof</td><td>Reseñas, testimonios, métricas (${prospect.rating}⭐)</td></tr>

<tr><td>3</td><td>Servicios</td><td>Grid de servicios principales</td></tr>

<tr><td>4</td><td>Contacto</td><td>Mapa + Teléfono (${prospect.phone || 'Asignar Contacto'}) + WhatsApp</td></tr>

</table>



<h3 style="font-size:12pt;margin-bottom:5mm">Checklist de Assets Requeridos</h3>

<ul class="checklist mb-2">

<li>Logo del cliente (solicitar o diseñar de acuerdo a ${rubro})</li>

<li>Fotos del local (Sesión fotográfica incluida según paquete local)</li>

<li>Fotos de antes/después o portafolio (con permisos)</li>

<li>Iconos de servicios</li>

<li>Textos y copy aprobados por el cliente</li>

</ul>



<h3 style="font-size:12pt;margin-bottom:5mm">Animaciones Recomendadas</h3>

<div class="grid-2">

<div class="card">

<h4>Hero</h4>

<p>Fade-in + counter de experiencia</p>

</div>

<div class="card">

<h4>Servicios</h4>

<p>Bento cards con hover glow</p>

</div>

<div class="card">

<h4>Contacto</h4>

<p>Parallax sutil para ${rubro}</p>

</div>

<div class="card">

<h4>General</h4>

<p>Scroll-triggered reveals</p>

</div>

</div>

</div>

</div>

<div class="page-footer">STUDIO JARABA © 2026 — CONFIDENCIAL</div>

</div>

<!-- PAGE 5: INVERSIÓN RECOMENDADA -->
<div class="page">
<div class="page-content">
<div class="section-header">
<h2>05. Inversión Recomendada</h2><span>PAQUETE ${p.name.toUpperCase()}</span>
</div>

<div style="margin-top: 10mm; display: flex; flex-direction: column; gap: 10mm;">
    <!-- Main Pricing Card -->
    <div style="background: #ffffff; border: 2px solid var(--primary); border-radius: 20px; overflow: hidden; box-shadow: 0 10px 25px rgba(255, 92, 53, 0.1);">
        <div style="background: var(--primary); padding: 8mm; color: white; text-align: center;">
            <h3 style="font-size: 18pt; margin-bottom: 2mm; color: white;">${p.name}</h3>
            <p style="font-size: 10pt; opacity: 0.9; text-transform: uppercase; letter-spacing: 1px;">Solución Integral para ${prospect.name}</p>
        </div>
        
        <div style="padding: 10mm;">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10mm; margin-bottom: 8mm;">
                <div style="text-align: center; padding: 5mm; background: var(--light); border-radius: 12px;">
                    <p style="font-size: 9pt; color: var(--gray); text-transform: uppercase; margin-bottom: 2mm;">Inversión Inicial</p>
                    <h4 style="font-size: 24pt; color: var(--dark);">$${p.setupPrice}<span style="font-size: 10pt; vertical-align: middle; margin-left: 2px;">USD</span></h4>
                </div>
                <div style="text-align: center; padding: 5mm; background: #fff5f2; border-radius: 12px; border: 1px solid #ffe4db;">
                    <p style="font-size: 9pt; color: var(--primary); text-transform: uppercase; margin-bottom: 2mm;">Mantenimiento Mensual</p>
                    <h4 style="font-size: 24pt; color: var(--primary);">$${p.monthlyPrice}<span style="font-size: 10pt; vertical-align: middle; margin-left: 2px;">USD</span></h4>
                </div>
            </div>

            <h4 style="font-size: 11pt; margin-bottom: 5mm; border-bottom: 1px solid var(--border); padding-bottom: 2mm;">¿QUÉ INCLUYE TU PLAN?</h4>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4mm;">
                ${(function() {
                    const features = {
                        esencial: ["Diseño Web One-Page", "Optimización Google Maps", "Hosting y Dominio (1 año)", "Botón de WhatsApp Directo", "Certificado SSL de Seguridad", "Adaptable a Móviles"],
                        corporativo: ["Web Multi-sección (5 págs)", "SEO Local Avanzado", "Gestión de Reseñas", "Google Business Profile Pro", "Formularios de Contacto", "Hosting de Alta Velocidad"],
                        businessPro: ["Embudo de Ventas (Funnel)", "CRM de Gestión de Leads", "Campañas Google Ads Setup", "Automatización de Correo", "Copywriting Persuasivo", "Soporte Técnico 24/7"],
                        elite: ["Estrategia Digital 360°", "Google Ads + Meta Ads", "Contenido Mensual", "Reporte Mensual de ROI", "Optimización Continua", "Account Manager Dedicado"]
                    };
                    const currentFeatures = features[paqueteId as keyof typeof features] || features.esencial;
                    return currentFeatures.map(f => `
                        <div style="display: flex; align-items: center; gap: 3mm; font-size: 9.5pt; color: #444;">
                            <span style="color: var(--primary); font-weight: bold;">✓</span>
                            <span>${f}</span>
                        </div>
                    `).join('');
                })()}
            </div>
        </div>
    </div>

    <!-- Note -->
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 6mm; border-radius: 12px; display: flex; align-items: center; gap: 5mm;">
        <div style="background: white; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
            <span style="font-size: 16pt;">💡</span>
        </div>
        <p style="font-size: 9pt; color: #64748b; margin: 0; line-height: 1.4;">
            Este plan ha sido seleccionado específicamente para resolver los puntos críticos detectados en tu auditoría digital. La inversión mensual cubre el hosting premium, actualizaciones de seguridad y el mantenimiento de tu visibilidad en Google.
        </p>
    </div>
</div>

</div>

<div class="page-footer">STUDIO JARABA © 2026 — CONFIDENCIAL</div>

</div>



<!-- PAGE 5: CIERRE Y FIRMA -->

<div class="page">

<div class="page-content">

<div class="section-header">

<h2>06. Próximos Pasos</h2><span>CIERRE</span>

</div>

<div style="background: white; border: 1px solid #e2e8f0; padding: 10mm; border-radius: 12px; margin-top: 10mm; display: flex; flex-direction: column; align-items: center; gap: 8mm; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03);">

<div style="text-align: center;">

<p style="font-family: 'Outfit', sans-serif; font-size: 16pt; font-weight: 700; color: #0f172a; margin: 0; line-height: 1.3;">

"Este diagnóstico es el primer paso hacia la transformación digital de <span style="color: var(--primary);">${prospect.name}</span>."

</p>

</div>

<div style="width: 100%; height: 1px; background: linear-gradient(90deg, rgba(226,232,240,0) 0%, rgba(226,232,240,1) 50%, rgba(226,232,240,0) 100%);"></div>

<div style="display: flex; flex-direction: row; justify-content: space-between; width: 100%; align-items: center;">

<div style="display: flex; align-items: center; gap: 4mm;">

<div style="width: 48px; height: 48px; border-radius: 50%; background: #f8fafc; border: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: center; font-family: 'Outfit', sans-serif; font-weight: 700; color: var(--primary); font-size: 14pt;">

GJ

</div>

<div style="text-align: left;">

<p style="font-family: 'Outfit', sans-serif; font-size: 13pt; font-weight: 700; color: #1e293b; margin: 0; letter-spacing: -0.01em;">Germán Jaraba</p>

<p style="font-size: 9pt; color: #64748b; margin: 2px 0 0 0; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">Gerente General · Studio Jaraba</p>

<a href="https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}" style="font-size: 9.5pt; color: var(--primary); text-decoration: none; font-weight: 600; display: inline-flex; align-items: center; gap: 4px; margin-top: 4px; padding: 2px 8px; background: #fff5f2; border-radius: 12px; border: 1px solid #ffe4db;">

<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>

+${whatsappNumber.replace(/[^0-9]/g, '')}

</a>

</div>

</div>

<div style="text-align: right; background: #f8fafc; padding: 12px 16px; border-radius: 8px; border: 1px dashed #cbd5e1;">

<p style="font-size: 8pt; color: #64748b; margin: 0; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">Validez de la Propuesta</p>

<div style="display: flex; align-items: center; gap: 6px; justify-content: flex-end; margin-top: 4px;">

<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>

<p style="font-family: 'Outfit', sans-serif; font-size: 11pt; color: #0f172a; font-weight: 700; margin: 0;">15 DÍAS NATURALES</p>

</div>

</div>

</div>

</div>

</div>

<div class="page-footer">STUDIO JARABA © 2026 — CONFIDENCIAL</div>

</div>



</body>



</html>`;



    return htmlContent;

}