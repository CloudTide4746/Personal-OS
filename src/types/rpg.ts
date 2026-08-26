export const RPG_ATTRIBUTES = ["intelligence", "strength", "charisma", "wealth", "reputation", "equipment"] as const;

export type RpgAttribute = (typeof RPG_ATTRIBUTES)[number];

export interface RpgProfile {
  id: "player";
  name: string;
  age: number;
  career: string;
  initialXp: Record<RpgAttribute, number>;
  createdAt: Date;
  updatedAt: Date;
}

export interface RpgRecord {
  id?: number;
  title: string;
  attribute: RpgAttribute;
  xp: number;
  createdAt: Date;
}
