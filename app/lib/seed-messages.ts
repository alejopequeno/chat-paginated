import type { Message } from "./types"

const USERS = [
  { id: "user-1", name: "Vos", avatar: "https://i.pravatar.cc/150?u=user-1" },
  { id: "user-2", name: "Eliseo", avatar: "https://i.pravatar.cc/150?u=user-2" },
  { id: "user-3", name: "Jayne", avatar: "https://i.pravatar.cc/150?u=user-3" },
  { id: "user-4", name: "Nikita", avatar: "https://i.pravatar.cc/150?u=user-4" },
  { id: "user-5", name: "Lew", avatar: "https://i.pravatar.cc/150?u=user-5" },
]

const TEXTS = [
  "Che, cómo va todo?",
  "Bien bien, acá laburando",
  "Alguien vio el PR que mandé?",
  "Sí, lo estoy revisando ahora",
  "Tiene buena pinta, solo un par de comments",
  "Dale, los miro en un rato",
  "Alguno tiene el link del Figma?",
  "Sí, te lo paso por acá",
  "Gracias!",
  "De nada",
  "Ojo que el build está roto en main",
  "Ah sí? Qué error tira?",
  "Un type error en el componente de auth",
  "Lo fixeo yo, dame 5 min",
  "Genial, gracias",
  "Listo, ya pusheé el fix",
  "Tremendo, gracias crack",
  "Alguno quiere hacer pair programming?",
  "Yo puedo en un rato",
  "Dale, te mando el meet",
  "Arrancamos con el sprint nuevo mañana",
  "Qué tasks tenemos?",
  "Te paso el board de Linear",
  "Perfecto",
  "Alguien probó la nueva lib de animaciones?",
  "Sí, framer motion v11 está muy buena",
  "La estoy usando en el proyecto de la landing",
  "Queda tremendo el scroll parallax",
  "Buenísimo, después lo miro",
  "El deploy de staging está andando?",
  "Sí, lo acabo de verificar",
  "Joya",
  "Me voy a almorzar, vuelvo en 1h",
  "Buen provecho!",
  "Gracias che",
  "Alguno tiene experiencia con WebSockets?",
  "Yo usé Socket.io en un proyecto anterior",
  "Y qué onda? Escala bien?",
  "Con Redis pub/sub sí, sin eso se complica",
  "Buena data, gracias",
]

function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) & 0xffffffff
    return (state >>> 0) / 0xffffffff
  }
}

function generateMessages(): Message[] {
  const random = seededRandom(42)
  const messages: Message[] = []
  const now = new Date("2026-03-28T06:00:00Z")
  let currentTime = new Date(now.getTime() - 200 * 5 * 60 * 1000)

  let burstRemaining = 0
  let burstUser = USERS[0]

  for (let i = 0; i < 200; i++) {
    let user: typeof USERS[number]
    let intervalMs: number

    if (burstRemaining > 0) {
      // Continue burst: same user, 5-30 seconds apart
      user = burstUser
      intervalMs = (5 + Math.floor(random() * 25)) * 1000
      burstRemaining--
    } else {
      // Normal message or start a new burst
      const isOwnMessage = random() < 0.3
      user = isOwnMessage
        ? USERS[0]
        : USERS[1 + Math.floor(random() * (USERS.length - 1))]

      // 40% chance to start a burst of 2-4 messages
      if (random() < 0.4) {
        burstRemaining = 1 + Math.floor(random() * 3)
        burstUser = user
        intervalMs = (1 + Math.floor(random() * 5)) * 60 * 1000
      } else {
        intervalMs = (1 + Math.floor(random() * 14)) * 60 * 1000
      }
    }

    currentTime = new Date(currentTime.getTime() + intervalMs)

    messages.push({
      id: `msg-${String(i + 1).padStart(3, "0")}`,
      userId: user.id,
      userName: user.name,
      avatarUrl: user.avatar,
      text: TEXTS[Math.floor(random() * TEXTS.length)],
      timestamp: currentTime.toISOString(),
    })
  }

  return messages
}

export const SEED_MESSAGES = generateMessages()
