<template>
  <a-card :bordered="false" style="display: flex;justify-content:center;height: 100%" >
    <div style="margin:100px auto;text-align:center;">
      <img src="~@/assets/welcome.png" class="logo" alt="logo">
      <div style="margin-top:24px;">
        <a-button type="primary" icon="laptop" @click="goBigScreen">仓储运营可视化大屏</a-button>
      </div>
    </div>
  </a-card>
</template>

<script>
export default {
  name: 'Welcome',
  methods: {
    goBigScreen () {
      this.$router.push({ name: 'bigScreen' })
    }
  }
}
</script>

<style lang="less" scoped>

</style>
