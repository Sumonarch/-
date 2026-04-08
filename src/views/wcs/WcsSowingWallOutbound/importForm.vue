<template>
  <a-modal
    title="导入播种墙出库"
    :visible="visible"
    :confirmLoading="confirmLoading"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <a-spin :spinning="confirmLoading">
      <a-upload
        :show-upload-list="false"
        :before-upload="beforeUpload"
        :custom-request="customRequest"
        accept=".xlsx, .xls"
      >
        <a-button type="primary">
          <a-icon type="upload" /> 选择文件
        </a-button>
      </a-upload>
      <p style="margin-top: 16px; color: #999;">请选择Excel文件进行导入</p>
    </a-spin>
  </a-modal>
</template>

<script>
import { wcsSowingWallOutboundImport } from '@/api/modular/wcs/WcsSowingWallOutbound'

export default {
  data() {
    return {
      visible: false,
      confirmLoading: false,
      file: null
    }
  },
  methods: {
    show() {
      this.visible = true
      this.file = null
    },
    beforeUpload(file) {
      this.file = file
      return false
    },
    customRequest() {
      // 自定义上传逻辑，在handleSubmit中处理
    },
    handleSubmit() {
      if (!this.file) {
        this.$message.warning('请选择要导入的文件')
        return
      }
      this.confirmLoading = true
      const formData = new FormData()
      formData.append('file', this.file)
      wcsSowingWallOutboundImport(formData).then((res) => {
        this.confirmLoading = false
        if (res.success) {
          this.$message.success('导入成功')
          this.$emit('ok')
          this.handleCancel()
        } else {
          this.$message.error('导入失败：' + res.message)
        }
      }).catch((err) => {
        this.confirmLoading = false
        this.$message.error('导入错误：' + err.message)
      })
    },
    handleCancel() {
      this.visible = false
      this.file = null
    }
  }
}
</script>
