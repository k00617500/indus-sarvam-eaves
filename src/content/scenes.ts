export const SCENES = {
  greet: 'Greetings and introductions', way: 'Directions', ride: 'Autos and buses', market: 'Market and bargaining',
  food: 'Meals', stay: 'Rooms and landlords', follow: 'Instructions you will hear', help: 'Help and emergencies',
} as const
export type Scene = keyof typeof SCENES
