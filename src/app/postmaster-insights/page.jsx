import PostmasterClient from "@/components/PostmasterClient";

export const dynamic = 'force-dynamic'; // Ensures no prerendering
export default function Page() {
  return <PostmasterClient />
}


// import React from 'react'

// function postmasterInsights() {
//   return (
//     <PostmasterClient />
//   )
// }

// export default postmasterInsights