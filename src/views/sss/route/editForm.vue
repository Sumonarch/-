<template>
  <a-modal
    title="线路编辑"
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
              label="点位名称"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input 
                placeholder="请输入点位名称" 
                v-decorator="['pointName', {
                  rules: [{required: true, message: '请输入点位名称！'}]
                }]" 
              />
            </a-form-item>
          </a-col>

          <!-- 第二列 -->
          <a-col :span="12">
            <a-form-item
              label="地址"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input 
                placeholder="请输入地址" 
                v-decorator="['address', {
                  rules: [{required: true, message: '请输入地址！'}]
                }]" 
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="第三方设备号"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input 
                placeholder="请输入第三方设备号" 
                v-decorator="['thirdPartyDeviceNo', {
                  rules: [{required: true, message: '请输入第三方设备号！'}]
                }]"
              />
            </a-form-item>
          </a-col>

          <a-col :span="12">
            <a-form-item
              label="货柜编码"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input 
                placeholder="请输入货柜编码" 
                v-decorator="['cabinetCode', {
                  rules: [{required: true, message: '请输入货柜编码！'}]
                }]" 
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <!-- <a-col :span="12">
            <a-form-item
              label="司机"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input 
                placeholder="请输入司机信息" 
                v-decorator="['driver', {
                  rules: [{required: true, message: '请输入司机信息！'}]
                }]" 
              />
            </a-form-item>
          </a-col> -->

          <a-col :span="12">
            <a-form-item
              label="线路"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input 
                placeholder="请输入线路信息" 
                v-decorator="['routeLine', {
                  rules: [{required: true, message: '请输入线路信息！'}]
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
import { sssRouteEdit } from '@/api/modular/sss/routeManage'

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
          pointName: record.pointName || '',
          address: record.address || '',
          thirdPartyDeviceNo: record.thirdPartyDeviceNo || '',
          cabinetCode: record.cabinetCode || '',
          driver: record.driver || '',
          routeLine: record.routeLine || ''
        })
      }, 100)
    },

    // 提交表单
    handleSubmit () {
      this.confirmLoading = true
      this.form.validateFields((errors, values) => {
        if (!errors) {
          sssRouteEdit(values).then((res) => {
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