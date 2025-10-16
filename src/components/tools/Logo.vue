<template>
  <div class="logoginne">
    <router-link :to="{name:'Console'}">
      <!-- <LogoSvg alt="logo" /> -->
       <!-- 原来为svg，更改为图片方式 -->
      <img src="~@/assets/images/CompanyLogo.png" class="imgaeginne" alt="logo">
      <!-- <h1 v-if="showTitle">{{ this.titles }}</h1> -->
    </router-link>
  </div>
</template>

<style>
  .imgaeginne {
    width: 60%;
    height: 100%;
  }
  .logoginne {
    background: transparent;
    position: relative;
    text-align: center;
    height: 65px;
    overflow: hidden;
    line-height: 65px;
    -webkit-transition: all 0.3s;
    transition: all 0.3s;
  }
</style>

<script>
// import LogoSvg from '@/assets/images/CompanyLogo.svg?inline'
// import { mixin, mixinDevice } from '@/utils/mixin'

// export default {
//   name: 'Logo',
//   components: {
//     LogoSvg
//   },
//   mixins: [mixin, mixinDevice],
//   data () {
//     return {
//       titles: ''
//     }
//   },
//   props: {
//     title: {
//       type: String,
//       default: '', // Logo名字
//       required: false
//     },
//     showTitle: {
//       type: Boolean,
//       default: true,
//       required: false
//     }
//   },
//   created () {
//     if (this.layoutMode === 'topmenu') {
//       if (this.title.length > 8) {
//         this.titles = this.title.substring(0, 7) + '...'
//       } else {
//         this.titles = this.title
//       }
//     } else {
//       if (this.title.length > 10) {
//         this.titles = this.title.substring(0, 9) + '...'
//       } else {
//         this.titles = this.title
//       }
//     }
//   }
//}
</script>
