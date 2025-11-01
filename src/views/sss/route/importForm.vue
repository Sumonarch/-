<template>
  <a-modal title="导入线路数据" :width="600" :visible="visible" :confirmLoading="confirmLoading" :footer="null"
    @cancel="handleCancel">
    <a-spin :spinning="confirmLoading">
      <div class="import-container">
        <!-- 上传区域 -->
        <div class="upload-section">
          <a-upload-dragger name="file" :multiple="false" :accept="'.xlsx,.xls'" :before-upload="beforeUpload"
            :showUploadList="false">
            <p class="ant-upload-drag-icon">
              <a-icon type="inbox" />
            </p>
            <p class="ant-upload-text">点击或拖拽Excel文件到此区域上传</p>
            <p class="ant-upload-hint">
              支持 .xlsx, .xls 格式文件，请上传正确的线路数据文件
            </p>
          </a-upload-dragger>

          <!-- <div style="margin-top: 16px; text-align: center;">
            <a-button type="link" @click="downloadTemplate">
              <a-icon type="download" />下载导入模板
            </a-button>
          </div> -->
        </div>
      </div>
    </a-spin>
  </a-modal>
</template>

<script>
  import { sssRouteImport } from '@/api/modular/sss/routeManage'

  export default {
    data() {
      return {
        visible: false,
        confirmLoading: false,
      }
    },
    methods: {
      // 打开模态框
      show() {
        this.visible = true
      },

      // 上传前验证
      beforeUpload(file) {
        const isExcel = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
          file.type === 'application/vnd.ms-excel'
        if (!isExcel) {
          this.$message.error('只能上传Excel文件!')
          return false
        }
        const isLt10M = file.size / 1024 / 1024 < 10
        if (!isLt10M) {
          this.$message.error('文件大小不能超过10MB!')
          return false
        }
        this.handleImport(file)
        return false // 阻止自动上传
      },

      async handleImport(file) {
        this.confirmLoading = true
        const formData = new FormData()
        formData.append('file', file)

        const res = await sssRouteImport(formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          responseType: 'blob'
        }).catch(() => null)

        if (!res) {
          this.$message.error('网络错误或服务器异常')
          this.confirmLoading = false
          return
        }

        const blob = res.data
        const sniff = await new Promise(r => {
          const rd = new FileReader()
          rd.onload = () => r(rd.result)
          rd.readAsText(blob) // 读取整个 blob，不截断
        })

        const isJson = sniff.trim().startsWith('{')
        if (isJson) {
          const json = JSON.parse(sniff)  
          if (json.code != 200) {
            this.$message.error(json.message)
          }else
          {
            // 取 data 字段
            const data = json.data
            if (data.success) {
              this.$message.success(data.message)
            } else {
              this.$message.warning(data.message) // 业务失败
            }
          }
        }
        else{
          const sc = res.headers['x-success-count']
          const ec = res.headers['x-error-count']

          if (ec && parseInt(ec) > 0) {
            this.$message.warning(`导入完成，成功 ${sc} 条，失败 ${ec} 条`)
            this.downloadErrorFile(blob) // 直接传 blob
          } else {
            this.$message.success(`导入成功，共 ${sc} 条数据`)
          }
        }
        this.confirmLoading = false
        this.handleOk() // 立即关窗
      },

      // 下载错误文件（接收 blob）
      downloadErrorFile(blob) {
        const url = URL.createObjectURL(new Blob([blob], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        }))
        const link = document.createElement('a')
        link.href = url
        link.download = `线路导入错误信息_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`
        link.click()
        URL.revokeObjectURL(url)
        this.$message.info('错误文件已自动下载')
      },

      // 下载模板
      downloadTemplate() {
        // 创建空模板数据
        const templateData = [{
          '点位名称': '示例点位',
          '地址': '示例地址',
          '三方设备号': '可选',
          '货柜编码': '示例编码',
          '司机': '可选',
          '线路': '可选'
        }]

        // 这里可以调用后端生成模板文件，或者前端生成
        this.$message.info('模板下载功能需后端支持，请联系开发人员')
      },

      // 重新导入
      handleImportAgain() {
        this.uploadResult = null
        this.errorFileData = null
      },

      // 导入成功
      handleOk() {
        this.visible = false
        this.$emit('ok')
      },

      // 取消
      handleCancel() {
        this.visible = false
        this.uploadResult = null
        this.errorFileData = null
      }
    }
  }
</script>

<style scoped>
  .import-container {
    padding: 10px;
  }

  .upload-section {
    text-align: center;
  }

  .success-result,
  .error-result {
    text-align: center;
  }

  .result-section ul {
    text-align: left;
    margin: 0;
    padding-left: 20px;
  }
</style>