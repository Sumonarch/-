<template>
  <a-modal
    title="导入线路数据"
    :width="600"
    :visible="visible"
    :confirmLoading="confirmLoading"
    :footer="null"
    @cancel="handleCancel"
  >
    <a-spin :spinning="confirmLoading">
      <div class="import-container">
        <!-- 上传区域 -->
        <div class="upload-section" v-if="!uploadResult">
          <a-upload-dragger
            name="file"
            :multiple="false"
            :accept="'.xlsx,.xls'"
            :before-upload="beforeUpload"
            :showUploadList="false"
          >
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

        <!-- 导入结果展示 -->
        <div class="result-section" v-if="uploadResult">
          <div v-if="uploadResult.success" class="success-result">
            <a-alert
              message="导入成功"
              description={`成功导入 ${uploadResult.successCount} 条数据`}
              type="success"
              show-icon
            />
            <div style="margin-top: 16px; text-align: center;">
              <a-button type="primary" @click="handleOk">确定</a-button>
              <a-button style="margin-left: 8px" @click="handleImportAgain">继续导入</a-button>
            </div>
          </div>

          <div v-if="uploadResult.error" class="error-result">
            <a-alert
              message="导入完成，但有错误"
              description={`成功: ${uploadResult.successCount} 条，失败: ${uploadResult.errorCount} 条`}
              type="warning"
              show-icon
            />
            
            <div style="margin-top: 16px;">
              <p>错误类型统计：</p>
              <ul>
                <li v-for="(count, type) in uploadResult.errorTypes" :key="type">
                  {{ type }}: {{ count }} 条
                </li>
              </ul>
            </div>

            <div style="margin-top: 16px; text-align: center;">
              <a-button type="primary" @click="downloadErrorFile">下载错误文件</a-button>
              <a-button style="margin-left: 8px" @click="handleImportAgain">重新导入</a-button>
            </div>
          </div>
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
      uploadResult: null,
      errorFileData: null
    }
  },
  methods: {
    // 打开模态框
    show() {
      this.visible = true
      this.uploadResult = null
      this.errorFileData = null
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

    // 执行导入
    async handleImport(file) {
      this.confirmLoading = true
      
      const formData = new FormData()
      formData.append('file', file)
      
      try {
        const response = await sssRouteImport(formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          },
          responseType: 'blob' // 重要：支持接收文件流
        })
        
        // 检查是否返回错误文件（通过响应头判断）
        const successCount = response.headers['x-success-count']
        const errorCount = response.headers['x-error-count']
        const errorTypes = response.headers['x-error-types']
        
        if (errorCount && parseInt(errorCount) > 0) {
          // 有错误，返回的是错误文件
          this.errorFileData = response.data
          this.uploadResult = {
            error: true,
            successCount: parseInt(successCount) || 0,
            errorCount: parseInt(errorCount) || 0,
            errorTypes: errorTypes ? JSON.parse(errorTypes) : {}
          }
        } else {
          // 完全成功
          this.uploadResult = {
            success: true,
            successCount: parseInt(successCount) || 0
          }
          this.$message.success(`导入成功，共${successCount}条数据`)
        }
      } catch (error) {
        console.error('导入失败:', error)
        
        // 尝试解析错误信息
        if (error.response && error.response.data) {
          try {
            const errorText = await new Promise((resolve) => {
              const reader = new FileReader()
              reader.onload = () => resolve(reader.result)
              reader.readAsText(error.response.data)
            })
            const errorJson = JSON.parse(errorText)
            this.$message.error(errorJson.message || '导入失败')
          } catch {
            this.$message.error('导入失败，请检查文件格式')
          }
        } else {
          this.$message.error('导入失败，网络错误或服务器异常')
        }
      } finally {
        this.confirmLoading = false
      }
    },

    // 下载错误文件
    downloadErrorFile() {
      if (!this.errorFileData) return
      
      const blob = new Blob([this.errorFileData], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `线路导入错误信息_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`
      link.click()
      URL.revokeObjectURL(url)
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

.success-result, .error-result {
  text-align: center;
}

.result-section ul {
  text-align: left;
  margin: 0;
  padding-left: 20px;
}
</style>