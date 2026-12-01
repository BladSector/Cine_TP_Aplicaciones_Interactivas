import { Component } from 'react'

export default class LimiteErroresRuta extends Component {
  state = { fallo: false }

  static getDerivedStateFromError() {
    return { fallo: true }
  }

  render() {
    if (this.state.fallo) {
      return (
        <section className="info-box info-box--error" role="alert">
          <p><strong>No pudimos abrir esta página</strong></p>
          <p>Revisá tu conexión y volvé a cargar la página.</p>
          <button type="button" className="primary-button" onClick={() => window.location.reload()}>
            Volver a cargar
          </button>
        </section>
      )
    }

    return this.props.children
  }
}
