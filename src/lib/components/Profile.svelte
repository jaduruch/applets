<script lang="ts">
  import { profile } from '#lib/config.ts';
  import SocialLinks from './SocialLinks.svelte';
</script>
<section class="profile" aria-labelledby="profile-name">
  {#if profile.image}<img class="avatar" src={profile.image} alt={profile.name} width="88" height="88" />{/if}
  <h1 id="profile-name">{profile.name}</h1>
  <p class="bio">{profile.bio}</p>
  <SocialLinks />
</section>
