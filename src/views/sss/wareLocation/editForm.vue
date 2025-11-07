<template>
  <a-modal
    title="库位编辑"
    :width="1000"
    :visible="visible"
    :confirmLoading="confirmLoading"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <a-spin :spinning="confirmLoading">
      <a-form :form="form">
        <!-- 隐藏的ID字段 -->
        <a-form-item style="display: none;">
          <a-input v-decorator="['id']" />
        </a-form-item>

        <!-- 一行两列布局 -->
        <a-row :gutter="16">
          <!-- 第一列 -->
          <a-col :span="12">
            <a-form-item
              label="商品名称"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input 
                placeholder="请输入商品名称" 
                v-decorator="['productName', {
                  rules: [{required: true, message: '请输入商品名称！'}]
                }]" 
              />
            </a-form-item>
          </a-col>

          <!-- 第二列 -->
          <a-col :span="12">
            <a-form-item
              label="商品条码"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input 
                placeholder="请输入商品条码" 
                v-decorator="['productBarcode', {
                  rules: [{required: true, message: '请输入商品条码！'}]
                }]" 
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="库位名称"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input 
                placeholder="请输入库位名称" 
                v-decorator="['locationName', {
                  rules: [{required: true, message: '请输入库位名称！'}]
                }]" 
              />
            </a-form-item>
          </a-col>

          <a-col :span="12">
            <a-form-item
              label="库位类型"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input 
                placeholder="请输入库位类型" 
                v-decorator="['locationType', {
                  rules: [{required: true, message: '请输入库位类型！'}]
                }]" 
              />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-spin>
  </a-modal>
</template>

<script>
import { sssWareLocationEdit } from '@/api/modular/sss/wareLocationManage'

export default {
  data () {
    return {
      labelCol: {
        xs: { span: 24 },
        sm: { span: 6 }
      },
      wrapperCol: {
        xs: { span: 24 },
        sm: { span: 16 }
      },
      visible: false,
      confirmLoading: false,
      form: this.$form.createForm(this)
    }
  },
  methods: {
    // 初始化编辑表单
    edit (record) {
      this.visible = true
      // 延迟设置表单值，确保模态框渲染完成
      setTimeout(() => {
        this.form.setFieldsValue({
          id: record.id,
          productName: record.productName || '',
          productBarcode: record.productBarcode || '',
          locationName: record.locationName || '',
          locationType: record.locationType || ''
        })
      }, 100)
    },

    // 提交表单
    handleSubmit () {
      this.confirmLoading = true
      this.form.validateFields((errors, values) => {
        if (!errors) {
          sssWareLocationEdit(values).then((res) => {
            if (res.success) {
              this.$message.success('编辑成功')
              this.visible = false
              this.$emit('ok')
              this.form.resetFields()
            } else {
              this.$message.error('编辑失败：' + res.message)
            }
          }).catch((err) => {
            this.$message.error('操作失败：' + err.message)
          }).finally(() => {
            this.confirmLoading = false
          })
        } else {
          this.confirmLoading = false
        }
      })
    },

    // 取消编辑
    handleCancel () {
      this.form.resetFields()
      this.visible = false
    }
  }
}
</script>