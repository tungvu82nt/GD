# Page snapshot

```yaml
- generic [ref=e4]:
  - generic [ref=e5]:
    - img [ref=e10]
    - heading "Logistics Dispatch" [level=2] [ref=e15]
  - generic [ref=e16]:
    - heading "Đăng Nhập" [level=1] [ref=e17]
    - paragraph [ref=e19]: ❌ Username or password is incorrect
    - generic [ref=e20]:
      - generic [ref=e21]:
        - generic [ref=e22]: Số điện thoại / Tên đăng nhập
        - generic [ref=e23]:
          - img [ref=e25]
          - textbox "Nhập số điện thoại hoặc tên đăng nhập" [ref=e28]: admin
      - generic [ref=e29]:
        - generic [ref=e31]: Mật khẩu
        - generic [ref=e32]:
          - img [ref=e34]
          - textbox "Nhập mật khẩu" [ref=e37]: admin123456
          - button [ref=e38]:
            - img [ref=e39]
        - link "Quên mật khẩu?" [ref=e43] [cursor=pointer]:
          - /url: "#"
      - button "ĐĂNG NHẬP" [ref=e44]:
        - generic [ref=e45]: ĐĂNG NHẬP
    - generic [ref=e48]: Hoặc
    - button "Vân tay / FaceID" [ref=e51] [cursor=pointer]:
      - img [ref=e53]
      - generic [ref=e62]: Vân tay / FaceID
    - paragraph [ref=e64]:
      - text: Chưa có tài khoản?
      - link "Đăng ký ngay" [ref=e65] [cursor=pointer]:
        - /url: "#"
    - generic [ref=e66]: "Admin: 0123456789 / admin123 · Driver: 0987654321 / password123"
```