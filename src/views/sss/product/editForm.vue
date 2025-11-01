<template>
  <a-modal
    title="商品编辑"
    :width="600" 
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
          <a-col :span="24">
            <a-form-item
              label="箱规"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input-number
                style="width: 100%;"
                placeholder="请输入箱规" 
                v-decorator="['boxSpec', {
                  rules: [{required: true, message: '请输入箱规！'}]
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
import { sssProductEdit } from '@/api/modular/sss/productManage'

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
          boxSpec: record.boxSpec || 0,
        })
      }, 100)
    },

    // 提交表单
    handleSubmit () {
      this.confirmLoading = true
      this.form.validateFields((errors, values) => {
        if (!errors) {
          sssProductEdit(values).then((res) => {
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