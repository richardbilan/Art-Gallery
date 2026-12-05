import VisitorCharacter from './VisitorCharacter'

function OtherPlayer({ player, chatMessage }) {
  return <VisitorCharacter player={player} chatMessage={chatMessage} />
}

export default OtherPlayer
