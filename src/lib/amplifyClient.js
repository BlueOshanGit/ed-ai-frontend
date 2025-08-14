import { Amplify } from "aws-amplify";
import { Auth } from "aws-amplify/auth";

Amplify.configure({
  Auth: {
    Cognito: {
      region: "ap-south-1",
      userPoolId: "ap-south-1_WwbsVz8Se",
      userPoolClientId: "4cf8pr0tpk08f75h3k5u1433ib",
      loginWith: {
        // allow username or email logins
        username: true,
        email: true,
      },
      authenticationFlowType: "USER_PASSWORD_AUTH",
    },
  },
});
