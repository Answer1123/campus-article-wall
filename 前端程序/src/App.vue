<template>
  <div class="app-root">
    <div v-if="userStore.isLogin" class="authed">
      <StudentHeader v-if="route === 'main'" />
      <SettingsView v-if="route === 'settings'" :on-back="closeSettings" />
      <ItemCommentsView v-else-if="route === 'itemComments'" :item-id="currentItemId" :on-back="closeItemComments" />
      <ItemDetailView
        v-else-if="route === 'itemDetail'"
        :item-id="currentItemId"
        :refresh-tag="detailRefreshTag"
        :on-back="closeItemDetail"
        :on-open-comments="openItemComments"
        :on-open-edit="openEditItem"
      />
      <EditItemView
        v-else-if="route === 'editItem'"
        :item-id="currentItemId"
        :on-back="closeEditItem"
        :on-saved="onItemEdited"
      />
      <PublishItemView v-else-if="route === 'publishItem'" :on-back="closePublishItem" :on-published="onItemPublished" />
      <UserArticlesView
        v-else-if="route === 'userArticles'"
        :user-id="currentUserId"
        :user-name="currentUserName"
        :on-back="closeUserArticles"
        :on-open-comments="openItemComments"
        :on-open-detail="openItemDetail"
      />

      <div v-else class="page-body">
        <AllArticles
          v-if="activePage === 'all'"
          :on-open-comments="openItemComments"
          :on-open-detail="openItemDetail"
          :on-open-user="openUserArticles"
        />
        <MyArticles
          v-else-if="activePage === 'mine'"
          :on-open-comments="openItemComments"
          :on-open-detail="openItemDetail"
          :on-open-publish="openPublishItem"
        />
        <MyComments v-else-if="activePage === 'comments'" />
        <MyProfile v-else title="郑浩" :show-back="false" :on-open-settings="openSettings" />
      </div>

      <div v-if="route === 'main'" class="bottom-nav">
        <button class="nav-item" :class="{ active: activePage === 'all' }" @click="activePage = 'all'">
          <span class="nav-icon">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M4 6.25A2.25 2.25 0 0 1 6.25 4h11.5A2.25 2.25 0 0 1 20 6.25v.5A2.25 2.25 0 0 1 17.75 9H6.25A2.25 2.25 0 0 1 4 6.75v-.5Zm2.25-.75a.75.75 0 0 0-.75.75v.5c0 .414.336.75.75.75h11.5a.75.75 0 0 0 .75-.75v-.5a.75.75 0 0 0-.75-.75H6.25ZM4 12.25A2.25 2.25 0 0 1 6.25 10h11.5A2.25 2.25 0 0 1 20 12.25v.5A2.25 2.25 0 0 1 17.75 15H6.25A2.25 2.25 0 0 1 4 12.75v-.5Zm2.25-.75a.75.75 0 0 0-.75.75v.5c0 .414.336.75.75.75h11.5a.75.75 0 0 0 .75-.75v-.5a.75.75 0 0 0-.75-.75H6.25ZM4 18.25A2.25 2.25 0 0 1 6.25 16h11.5A2.25 2.25 0 0 1 20 18.25v.5A2.25 2.25 0 0 1 17.75 21H6.25A2.25 2.25 0 0 1 4 18.75v-.5Zm2.25-.75a.75.75 0 0 0-.75.75v.5c0 .414.336.75.75.75h11.5a.75.75 0 0 0 .75-.75v-.5a.75.75 0 0 0-.75-.75H6.25Z"
              />
            </svg>
          </span>
          <span class="nav-text">所有文章</span>
        </button>
        <button class="nav-item" :class="{ active: activePage === 'mine' }" @click="activePage = 'mine'">
          <span class="nav-icon">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M7 3.75C7 2.784 7.784 2 8.75 2h6.5C16.216 2 17 2.784 17 3.75V5h1.25C19.216 5 20 5.784 20 6.75v14.5c0 .414-.336.75-.75.75H4.75A.75.75 0 0 1 4 21.25V6.75C4 5.784 4.784 5 5.75 5H7V3.75Zm1.5 1.25h7V3.75a.25.25 0 0 0-.25-.25h-6.5a.25.25 0 0 0-.25.25V5Zm-3 2.5v12.5h13V7.5a1 1 0 0 0-1-1h-12a1 1 0 0 0-1 1Zm3 2.25c0-.414.336-.75.75-.75h5.5a.75.75 0 0 1 0 1.5h-5.5a.75.75 0 0 1-.75-.75Zm0 4c0-.414.336-.75.75-.75h7.5a.75.75 0 0 1 0 1.5h-7.5a.75.75 0 0 1-.75-.75Zm0 4c0-.414.336-.75.75-.75h7.5a.75.75 0 0 1 0 1.5h-7.5a.75.75 0 0 1-.75-.75Z"
              />
            </svg>
          </span>
          <span class="nav-text">我的文章</span>
        </button>
        <button class="nav-item" :class="{ active: activePage === 'comments' }" @click="activePage = 'comments'">
          <span class="nav-icon">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M6.75 3h10.5C19.32 3 21 4.68 21 6.75v6.5C21 15.32 19.32 17 17.25 17H11.5l-3.85 3.3A.75.75 0 0 1 6.4 19.73L6.86 17H6.75C4.68 17 3 15.32 3 13.25v-6.5C3 4.68 4.68 3 6.75 3Zm0 1.5A2.25 2.25 0 0 0 4.5 6.75v6.5A2.25 2.25 0 0 0 6.75 15.5h1a.75.75 0 0 1 .74.87l-.3 1.78 2.55-2.18a.75.75 0 0 1 .49-.18h6.02a2.25 2.25 0 0 0 2.25-2.25v-6.5A2.25 2.25 0 0 0 17.25 4.5H6.75Zm1.25 3.25c0-.414.336-.75.75-.75h6.5a.75.75 0 0 1 0 1.5h-6.5a.75.75 0 0 1-.75-.75Zm0 3.5c0-.414.336-.75.75-.75h4.5a.75.75 0 0 1 0 1.5h-4.5a.75.75 0 0 1-.75-.75Z"
              />
            </svg>
          </span>
          <span class="nav-text">我的评论</span>
        </button>
        <button class="nav-item" :class="{ active: activePage === 'profile' }" @click="activePage = 'profile'">
          <span class="nav-icon">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M12 12.25a4.75 4.75 0 1 0 0-9.5 4.75 4.75 0 0 0 0 9.5Zm0-1.5a3.25 3.25 0 1 1 0-6.5 3.25 3.25 0 0 1 0 6.5ZM12 14c-4.418 0-8 2.462-8 5.5 0 .414.336.75.75.75h14.5a.75.75 0 0 0 .75-.75c0-3.038-3.582-5.5-8-5.5Zm0 1.5c3.25 0 5.962 1.55 6.42 3.25H5.58C6.038 17.05 8.75 15.5 12 15.5Z"
              />
            </svg>
          </span>
          <span class="nav-text">郑浩</span>
        </button>
      </div>
    </div>
    <MyLogin v-else />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useUserStore } from './stores/userStore';
import { useSettingsStore } from './stores/settingsStore'
import { useArticlesStore } from './stores/articlesStore'
import MyLogin from './views/MyLogin.vue';
import MyProfile from './views/MyProfile.vue'
import SettingsView from './views/SettingsView.vue'
import ItemCommentsView from './views/ItemCommentsView.vue'
import ItemDetailView from './views/ItemDetailView.vue'
import EditItemView from './views/EditItemView.vue'
import PublishItemView from './views/PublishItemView.vue'
import UserArticlesView from './views/UserArticlesView.vue'
import StudentHeader from './components/StudentHeader.vue'
import AllArticles from './views/AllArticles.vue'
import MyArticles from './views/MyArticles.vue'
import MyComments from './views/MyComments.vue'

const userStore = useUserStore();
const settingsStore = useSettingsStore()
const articlesStore = useArticlesStore()
const activePage = ref(userStore.lastActivePage || 'all')
const route = ref('main')
const currentItemId = ref(null)
const detailRefreshTag = ref(0)
const currentUserId = ref(null)
const currentUserName = ref('')

onMounted(() => {
  userStore.initSession()
})

watch(
  () => activePage.value,
  (v) => {
    if (!v) return
    if (typeof userStore.setLastActivePage === 'function') {
      userStore.setLastActivePage(v)
      return
    }
    userStore.lastActivePage = v
  }
)

const openSettings = () => {
  route.value = 'settings'
}

const closeSettings = () => {
  route.value = 'main'
}

const openItemComments = (it) => {
  currentItemId.value = it?.id ?? null
  if (!currentItemId.value) return
  route.value = 'itemComments'
}

const closeItemComments = () => {
  route.value = 'main'
}

const openItemDetail = (it) => {
  currentItemId.value = it?.id ?? null
  if (!currentItemId.value) return
  route.value = 'itemDetail'
}

const closeItemDetail = () => {
  route.value = 'main'
}

const openEditItem = (it) => {
  currentItemId.value = it?.id ?? currentItemId.value
  if (!currentItemId.value) return
  route.value = 'editItem'
}

const closeEditItem = () => {
  route.value = 'itemDetail'
}

const onItemEdited = () => {
  detailRefreshTag.value += 1
  route.value = 'itemDetail'
}

const openPublishItem = () => {
  route.value = 'publishItem'
}

const closePublishItem = () => {
  route.value = 'main'
}

const openUserArticles = (payload) => {
  const userId = payload?.userId ?? null
  if (!userId) return
  currentUserId.value = userId
  currentUserName.value = payload?.userName || ''
  route.value = 'userArticles'
}

const closeUserArticles = () => {
  route.value = 'main'
}

const onItemPublished = () => {
  activePage.value = 'mine'
  route.value = 'main'
}

watch(
  () => userStore.isLogin,
  (v) => {
    if (!v) {
      route.value = 'main'
      currentItemId.value = null
      return
    }
    const target = userStore.postLoginTarget || userStore.lastActivePage
    if (target) {
      activePage.value = target
      userStore.clearPostLoginTarget()
    }
    if (typeof articlesStore.fetchList === 'function') {
      articlesStore.fetchList().catch(() => {})
    }
  }
)

let articlesTimer = null
let commentsTimer = null

const restartArticlesTimer = () => {
  if (articlesTimer) window.clearInterval(articlesTimer)
  articlesTimer = null
  if (!userStore.isLogin) return
  if (!settingsStore.autoRefreshArticles) return
  const ms = Number(settingsStore.refreshIntervalMs) || 3000
  articlesTimer = window.setInterval(async () => {
    settingsStore.incArticlesCounter()
    try {
      if (typeof articlesStore.fetchAutoRefresh === 'function') {
        await articlesStore.fetchAutoRefresh(settingsStore.articlesCounter)
        return
      }
      if (typeof articlesStore.autoRefreshTick === 'function') {
        articlesStore.autoRefreshTick()
      }
    } catch (e) {
    }
  }, ms)
}

const restartCommentsTimer = () => {
  if (commentsTimer) window.clearInterval(commentsTimer)
  commentsTimer = null
  if (!settingsStore.autoRefreshComments) return
  const ms = Number(settingsStore.refreshIntervalMs) || 3000
  commentsTimer = window.setInterval(() => {
    settingsStore.incCommentsCounter()
  }, ms)
}

watch(
  () => [userStore.isLogin, settingsStore.autoRefreshArticles, settingsStore.refreshIntervalMs],
  restartArticlesTimer,
  { immediate: true }
)

watch(
  () => [settingsStore.autoRefreshComments, settingsStore.refreshIntervalMs],
  restartCommentsTimer,
  { immediate: true }
)

onBeforeUnmount(() => {
  if (articlesTimer) window.clearInterval(articlesTimer)
  if (commentsTimer) window.clearInterval(commentsTimer)
})
</script>

<style scoped>
.app-root {
  width: 100%;
}

.authed {
  width: 100%;
}

.page-body {
  padding-bottom: calc(56px + env(safe-area-inset-bottom));
}

.bottom-nav {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  height: 56px;
  padding-bottom: env(safe-area-inset-bottom);
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: #ffffff;
  border-top: 1px solid #eee;
  max-width: 540px;
  margin: 0 auto;
}

.nav-item {
  appearance: none;
  border: 0;
  background: transparent;
  font-size: 12px;
  color: #666;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.nav-icon {
  line-height: 0;
}

.nav-icon svg {
  width: 20px;
  height: 20px;
  display: block;
}

.nav-item.active {
  color: #1677ff;
  font-weight: 600;
}
</style>
