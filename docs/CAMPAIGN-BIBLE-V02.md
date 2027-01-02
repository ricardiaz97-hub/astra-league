# ASTRALIG — Campaign Narrative Bible
## Volume I: The Invasion
**Draft 0.2 — continuity locked | Narrative and mission design | Levels 01–08**

## Mandatory implementation scope — read first
- Levels 01, 02 and 03 already exist in the game. Levels 01 and 02 are locked: do not rewrite, regenerate, replace or modify them.
- Level 03 is locked except for its ending and outgoing transition. Preserve the existing agent sacrifice and all preceding content.
- Levels 04–08 are the new ground campaign missions described in this document. Tierra Adentro combines rural evacuation and tropical forest into ONE level; do not create a separate Raíces mission.
- Ascensión must take place at Plaza Salvador del Mundo in San Salvador.
- Inspect the existing repository and canonical scripts before making changes. Existing canon takes precedence over any incidental draft wording. Do not infer permission to rewrite existing content from the working titles or summaries.
- This document is a narrative/design brief, not authorization to implement everything at once. Report conflicts and proposed integration changes before development.

## Narrative direction
The existing invasion story begins as a humanitarian emergency and develops into a coordinated counteroffensive. The squad's first responsibility is to save people, not destroy the mothership. Every subsequent victory gives the resistance a practical reason to advance. El Salvador is a lived-in home worth protecting, not merely a backdrop.

Development notes are in English; proposed player-facing dialogue is in Spanish. Dialogue speaker labels are functional placeholders, not new canonical characters. Existing scripts, character voices, alien lore and the agent's identity must be reconciled with the repository before implementation. Proyecto Centinela and its capabilities are fictional proposals. Level names are working titles.

## ACT I — SURVIVE (EXISTING IMPLEMENTATION — LOCKED)

### 01 — Zona Cero
Existing playable market rescue mission. Preserve all current story, dialogue, objectives, gameplay, assets and transitions. This summary is context only; no implementation work requested.

### 02 — Bajo la Ciudad
Existing playable sewer mission leading to the hotel. Preserve all current story, dialogue, objectives, gameplay, assets and transitions. This summary is context only; no implementation work requested.

### 03 — Último Mensaje
Existing playable hotel mission. Preserve the agent's identity, death, emotional discovery, existing dialogue and gameplay up to the ending decision. Only revise the ending and outgoing mission transition. Do not rewrite or rebuild the level.

**Revised ending:** Retain the mothership reveal. Instead of immediately stealing or boarding a ship, the squad discovers that the agent's intelligence identifies isolated rural communities, evacuation routes and a reference to Proyecto Centinela. The squad prioritizes civilian safety before attempting the mothership assault.

**Proposed supplemental dialogue (adapt to existing voices and delivery):**
- COMMS: «Hay comunidades enteras incomunicadas en Ahuachapán. El agente dejó sus coordenadas y posibles rutas de evacuación.»
- COMMS: «También hay una referencia a un proyecto llamado Centinela. Tenemos que averiguar qué es.»
- SQUAD LEAD: «Primero pongamos a esa gente a salvo. Después iremos por esa nave.»

**New outgoing objective:** Establish the rural evacuation corridor. Transition to Level 04 — Tierra Adentro. Preserve the sacrifice; change only what happens next.

## ACT II — RECLAIM

### 04 — Tierra Adentro
**Setting:** Rural Ahuachapán and tropical forest inspired by La Quilta. **Tone:** Beauty interrupted by danger; human resilience.

**Opening:** Using the agent's coordinates, the squad travels into the countryside in a Humvee. Radio calls identify isolated communities whose evacuation routes have been severed.

**Story beats:**
1. Drive through rural roads and agricultural landscapes. Respond to distress calls at intersections.
2. Rescue residents from settlements surrounded by tropical vegetation. Optional rescues provide additional survivors for the later shelter scene, not a mandatory completion gate.
3. A damaged crossing forces the squad to leave the Humvee and traverse forest trails, rivers and ravines.
4. Discover an alien harvesting installation obstructing the evacuation corridor. Its energy core matches signatures in the agent's files. Free captives, disable the installation and recover the core.
5. Rejoin the Humvee and escort civilian vehicles toward safety.

**Sample dialogue:**
- DRIVER: «La carretera termina aquí. Pero hay más gente del otro lado.»
- CIVILIAN: «Pensamos que nadie iba a venir.»
- SQUAD LEAD: «Vinimos por ustedes. Vamos a salir juntos.»
- COMMS: «Esa firma energética coincide con los archivos del agente. Recuperen el núcleo si pueden hacerlo sin poner en riesgo la evacuación.»
- DRIVER: «¡Todos a bordo! ¡Nos vamos!»

**Closing:** The convoy reaches the protected corridor. Scientists reviewing the recovered core identify a possible application in Proyecto Centinela.

**Gimmick:** Humvee as recurring mobile support; branching rescue routes; forest traversal. Keep the tropical forest and rural evacuation within this single mission. All critical routes must work with base movement; perks unlock alternatives.

**Reward:** Survivors, evacuation corridor and alien energy core.

### 05 — Por Encima de las Nubes
**Setting:** Fictional high mountain in El Salvador; cloud forest, exposed rock, fog, wind, research facility. No snow. **Tone:** Discovery and scale.

**Opening:** The agent's files identify Proyecto Centinela, a classified human research program. Its scientists had developed a prototype capable of disrupting alien energy fields but lacked a compatible power source. The recovered core may solve that problem. Contact with the facility is intermittent.

**Story beats:**
- Ascend from a forested base camp through cliffs, damaged infrastructure and exposed ridges. The summit facility is visible when weather permits.
- Locate surviving researchers and restore internal systems.
- Learn that Centinela is not a planet-destroying superweapon: it disrupts alien shielding and control fields temporarily.
- Integrate the recovered core while defending the researchers from an alien incursion.
- Conduct a limited test and evacuate the researchers with the weapon's essential components and data.

**Sample dialogue:**
- SCIENTIST: «Llevamos meses intentando alimentar el prototipo. Ese núcleo… ¿de dónde lo sacaron?»
- SQUAD MEMBER: «Del bosque. Nos costó bastante traerlo.»
- SCIENTIST: «No va a destruir la nave. Pero podría abrir una brecha en sus defensas.»
- SQUAD LEAD: «Una oportunidad. Eso es todo lo que necesitamos.»

**Closing:** A successful test proves the technology works. Alien systems detect the unusual energy signature, setting up the attack on the evacuation network.

**Gimmick:** Large vertical ascent, changing wind and visibility, followed by a contrasting interior research sequence. Avoid mandatory perk-specific jumps.

**Reward:** Centinela prototype, researchers and knowledge of the mothership's vulnerability.

### 06 — La Última Luz
**Setting:** Regional evacuation shelter. **Tone:** Relief, vulnerability, determination.

**Opening:** The squad returns to a functioning shelter. Volunteers distribute food, medical personnel treat survivors and people rescued earlier appear in the environment. Allow a brief noncombat sequence to show the consequences of the player's work.

**Story beats:**
- Help prepare the shelter while the researchers assemble Centinela.
- Alien forces converge after tracking the prototype's energy signature.
- Defend interconnected shelter sectors while evacuation staff move civilians to protected areas.
- Restore interrupted power and protect the scientists during calibration.
- Centinela emits a localized defensive pulse that disables nearby alien systems long enough for allied forces to repel the assault. This consumes resources and does not permanently neutralize the invasion.

**Sample dialogue:**
- RESCUED CIVILIAN: «Ustedes nos sacaron de allá. Ahora nos toca ayudar.»
- COMMS: «Tenemos movimiento en varios sectores. Quieren llegar al prototipo.»
- SCIENTIST: «Necesito un poco más de tiempo.»
- SQUAD LEAD: «Lo vas a tener.»
- COMMS, AFTER THE BATTLE: «Los refugios siguen en pie. Las rutas están abiertas.»

**Closing:** Regional forces establish a stable evacuation network and agree on a coordinated offensive. Remaining threats are contained, not magically eliminated. The squad can now leave without abandoning the civilians it rescued.

**Gimmick:** Preparation followed by dynamic defense. Optional rescued civilians affect background population and acknowledgements, not combat power.

**Reward:** Secured shelters, coordinated resistance and operational Centinela.

## ACT III — COUNTERATTACK

### 07 — Recuperemos Nuestra Ciudad
**Setting:** Fictionalized San Salvador city blocks approaching Plaza Salvador del Mundo. **Tone:** Momentum, solidarity, earned confidence.

**Opening:** The resistance mobilizes at dawn. Intelligence identifies the mothership's transport field above Plaza Salvador del Mundo. Centinela must be brought into a position from which it can interrupt the ship's defenses.

**Story beats:**
- Advance alongside allied forces through occupied city blocks.
- Reclaim streets and restore a moving frontline as allied personnel occupy liberated areas.
- Protect the transport of Centinela and establish its firing position.
- Reach the approaches to the plaza. The monument and distant transport beam become visible.
- Hold the advance until the weapon is ready. The resistance will maintain the ground corridor while Astralig boards the ship.

**Sample dialogue:**
- COMMS: «Las unidades están listas. Hoy no vamos a retroceder.»
- ALLIED SOLDIER: «Nosotros mantenemos la calle. Ustedes sigan.»
- SQUAD MEMBER: «Ahí está… el Salvador del Mundo.»
- SCIENTIST: «Centinela está en posición. Cuando aseguren el área, podemos abrirles el camino.»

**Closing:** The squad arrives at the edge of the plaza. The mothership looms above the monument. Transition directly into Ascensión.

**Gimmick:** Moving frontline, allied presence and changing urban combat spaces. Distinguish this mission's advancing battle from the previous stationary defense.

**Reward:** Ground corridor and Centinela firing position.

### 08 — Ascensión
**Setting:** Plaza Salvador del Mundo, San Salvador, transitioning into the mothership. **Tone:** Monumental, hopeful, uncertain.

**Opening:** The alien transport field dominates the plaza. Its gravitational influence lifts debris and changes movement near its perimeter. The monument remains standing and recognizable.

**Story beats:**
- Secure the plaza and disable fictional alien devices controlling the transport field.
- Confirm the evacuation network remains protected and allied forces are holding the ground corridor.
- Centinela fires, temporarily disrupting the mothership's defenses and making the transport field accessible.
- The squad enters the beam. A playable ascent uses altered gravity, floating debris and descending alien reinforcements. Preserve aiming control and provide safe base-movement routes.
- Reach the mothership's hangar before the disruption expires.

**Sample dialogue:**
- SCIENTIST: «La ventana va a ser corta. Cuando se abra, tienen que entrar.»
- COMMS: «Los refugios están seguros. Nosotros mantenemos la posición.»
- SQUAD LEAD, QUIETLY: «Lo logramos, compañero.»
- COMMS: «¡Brecha abierta!»
- SQUAD LEAD: «Astralig, vamos.»

**Closing cinematic:** From the ascending squad's perspective, the monument, Salvadoran flag and city recede below. The mothership fills the frame. The squad reaches the hangar and the transport field closes behind them. End Volume I without resolving the alien invasion.

**Gimmick:** Variable gravity and playable vertical boarding. The beam is offset from the monument. Use a recognizable, gameplay-optimized interpretation of the plaza rather than assuming a surveyed reconstruction.

**Reward:** Access to the mothership; beginning of the next campaign volume.

## Narrative dependency chain
Market survivors → underground route → agent intelligence → rural evacuation and energy core → Centinela and scientists → secure shelters and united resistance → city corridor → mothership access.

## Implementation and continuity notes
- Preserve Levels 01–02 entirely and Level 03 entirely except for the explicitly scoped ending and outgoing transition. Proposed new dialogue applies only to that ending and Levels 04–08.
- Existing roster characters should receive lines according to their personalities. Do not introduce permanent named NPCs from this draft without approval.
- The agent's death should remain meaningful through his intelligence and one restrained callback in Ascensión. Avoid repeated exposition or sentimental speeches.
- Optional rescue state should be tracked only if feasible; the core campaign must function without persistent branching systems.
- Keep story scenes short and playable where appropriate. Reserve noninterruptible space for the hotel discovery and major transitions.
- Reuse existing objective, subtitle, radio, checkpoint, AI and cinematic systems after repository inspection.
- All timings, dialogue assignments, map layouts and technical feasibility remain provisional. No repository has been inspected for this draft.
- Mothership interior missions, alien motivations and the ultimate ending are intentionally left open for the next volume.
