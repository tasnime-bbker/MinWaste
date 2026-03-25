import { Resolver, Query, Args } from '@nestjs/graphql';
import { AnnonceService } from './annonce.service';
import { Item, ItemStatus } from './annonce.entity';

@Resolver(() => Item)
export class AnnonceResolver {
  constructor(private annonceService: AnnonceService) {}

  @Query(() => [Item], { name: 'annonces' })
  async getAnnonces() {
    return this.annonceService.findAll();
  }

  @Query(() => [Item], { name: 'items' })
  async getItems() {
    return this.annonceService.findAll();
  }

  @Query(() => Item, { nullable: true, name: 'annonce' })
  async getAnnonce(@Args('id') id: string) {
    return this.annonceService.findOne(id);
  }

  @Query(() => Item, { nullable: true, name: 'item' })
  async getItem(@Args('id') id: string) {
    return this.annonceService.findOne(id);
  }

  @Query(() => [Item], { name: 'annoncesByCategory' })
  async getAnnoncesByCategory(@Args('category') category: string) {
    return this.annonceService.findByCategory(category);
  }

  @Query(() => [Item], { name: 'itemsByCategory' })
  async getItemsByCategory(@Args('category') category: string) {
    return this.annonceService.findByCategory(category);
  }

  @Query(() => [Item], { name: 'itemsByStatus' })
  async getItemsByStatus(@Args('status') status: ItemStatus) {
    return this.annonceService.findByStatus(status);
  }

  @Query(() => [Item], { name: 'itemsByOwnerId' })
  async getItemsByOwnerId(@Args('ownerId') ownerId: string) {
    return this.annonceService.findByOwnerId(ownerId);
  }

  @Query(() => [Item], { name: 'annoncesByStatus' })
  async getAnnoncesByStatus(@Args('status') status: ItemStatus) {
    return this.annonceService.findByStatus(status);
  }

  @Query(() => [Item], { name: 'annoncesByOwnerId' })
  async getAnnoncesByOwnerId(@Args('ownerId') ownerId: string) {
    return this.annonceService.findByOwnerId(ownerId);
  }
}
