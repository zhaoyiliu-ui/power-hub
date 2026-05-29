//标签页的共享数据
import {defineStore} from "pinia";
import type {MenuItemType}  from "@/types/user.ts"
export const useTabsStore = defineStore('tabs', {
    state: () => ({
        tabs: [] as MenuItemType[],
        currentTab: {name: "",url: ""} as MenuItemType,
    }),
    actions: {
        addTab(item: MenuItemType) {
            //判断是否已存在，存在则不添加，不存在则添加到tabs 中
            if (!this.tabs.some(i => i.url === item.url)) {
                this.tabs.push(item)
            }
        },
        setCurrentTab(name: string, url: string) {
            this.currentTab.name = name
            this.currentTab.url = url
        },
        removeTab(url: string) {
            // 过滤出不等于当前url的tabs
            if(this.tabs.length >1){// 至少保留一个tab
                this.tabs = this.tabs.filter(i => i.url !== url)
                if (this.currentTab.url === url) {//如果删除的是当前高亮的tab，则设置最后一个tabs为当前高亮tab
                // 获取当前tabs的url
                    const lastTab = this.tabs[this.tabs.length - 1]
                    if (lastTab) {
                    this.setCurrentTab(lastTab.name, lastTab.url)
                }
            }
            }
        },
    }
})