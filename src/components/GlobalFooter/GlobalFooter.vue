<template>
  <div class="footer">
    <div class="links">
    </div>
    <!-- <div class="copyright">
      Copyright © 2022-{{currentYear}} <a target="_blank" href="http://www.szginnee.com/">Ginnee</a> All rights reserved.
    </div> -->
     <!-- Powered by <a target="_blank" href="https://www.xiaonuo.vip/">Snowy 1.8</a> -->
  </div>
</template>

<script>
export default {
  name: 'GlobalFooter',
  data () {
    return {
      currentYear: new Date().getFullYear()
    }
  }
}
</script>

<style lang="less" scoped>
.footer {
  padding: 0 16px;
  margin: 48px 0 24px;
  text-align: center;

  .links {
    margin-bottom: 8px;

    a {
      color: rgba(0, 0, 0, 0.45);

      &:hover {
        color: rgba(0, 0, 0, 0.65);
      }

      &:not(:last-child) {
        margin-right: 40px;
      }
    }
  }
  .copyright {
    color: rgba(0, 0, 0, 0.45);
    font-size: 14px;
  }
}
</style>