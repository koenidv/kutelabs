import { getCollection } from "astro:content"
import {
  generateNavigationMap,
  groupBySection,
  sortChallenges,
  type NavigationItem,
  type NavigationMap,
  type NavigationSection,
  withoutDevOnly,
} from "./navigationUtils"

/**
 * Singleton store for the navigation map to improve build performance
 */
class NavigationStore {
  private static instance: NavigationStore
  private challenges: NavigationItem[] | null = null
  private navigationMap: NavigationMap | null = null

  private constructor() {}

  static getInstance() {
    if (!NavigationStore.instance) {
      NavigationStore.instance = new NavigationStore()
    }
    return NavigationStore.instance
  }

  async getItems(): Promise<NavigationItem[]> {
    if (this.challenges && !import.meta.env.DEV) return this.challenges
    this.challenges = sortChallenges(
      withoutDevOnly(await getCollection("challenges"), import.meta.env.DEV)
    )
    return this.challenges
  }

  /** All sections including their lessons */
  async getSections(): Promise<NavigationSection[]> {
    return groupBySection(await this.getItems())
  }

  async getNavigationMap(): Promise<NavigationMap> {
    if (this.navigationMap && !import.meta.env.DEV) return this.navigationMap
    this.navigationMap = generateNavigationMap(await this.getItems())
    return this.navigationMap
  }

  async getNext(id: string): Promise<NavigationItem | null> {
    const navigationMap = await this.getNavigationMap()
    return navigationMap.get(id)?.next ?? null
  }
}

export const navigationStore = NavigationStore.getInstance()
