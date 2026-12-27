<template>

    <Sidebar class="w-52">
        <SidebarHeader>
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton size="lg" as-child>
                        <NuxtLink to="/">
                            <AppLogo class="h-6 w-6" />
                            <div class="grid flex-1 text-sm leading-tight">
                                <span class="truncate font-semibold">plitUp</span>
                            </div>
                        </NuxtLink>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
            <SidebarMenu>
                <SidebarMenuItem v-for="item in mainNavItems" :key="item.to">
                    <SidebarMenuButton as-child :is-active="route.path === item.to">
                        <NuxtLink :to="item.to">
                            <component :is="item.icon" v-if="item.icon" class="h-4 w-4" />
                            <span :class="{ 'ml-2': !item.icon }">{{ item.label }}</span>
                        </NuxtLink>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>

            <CollapsibleNavGroup v-if="isAdmin" :group="manageGroup" />
        </SidebarContent>

        <SidebarFooter>
            <SidebarMenu>
                <SidebarMenuItem>
                    <div class="grid px-2 py-1 text-sm leading-tight">
                        <span class="truncate font-semibold">{{ user?.name }}</span>
                        <span class="truncate text-xs text-muted-foreground">{{ user?.email }}</span>
                    </div>
                </SidebarMenuItem>
                <SidebarMenuItem>
                    <SidebarMenuButton @click="logout">
                        <LogOut class="h-4 w-4" />
                        <span>Cerrar sesión</span>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarFooter>

        <SidebarRail />
    </Sidebar>

</template>

<script setup lang="ts">
import { mainNavItems, manageGroup } from '~/composables/useNavigation';
import AppLogo from '~/components/icons/AppLogo.vue';
import CollapsibleNavGroup from '../collapsibleNavGroup/CollapsibleNavGroup.vue';
import { LogOut } from '@lucide/vue';

const route = useRoute();
const { user, clear } = useUserSession();
const { isAdmin } = useRole();

/** Cierra la sesión y vuelve a la pantalla de login. */
async function logout() {
    await clear();
    await navigateTo('/login');
}
</script>
